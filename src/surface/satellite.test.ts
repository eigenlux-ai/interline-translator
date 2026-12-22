import { afterEach, describe, expect, it, vi } from 'vitest';
import { SATELLITE_TAG } from '@/constants';
import { createSatellite } from './satellite';

/**
 * Satellite lifecycle management, tested through the public createSatellite API
 * (since the registry is internal). happy-dom provides attachShadow, MutationObserver,
 * and microtasks, which effectively cover the DOM behaviors: cleaning up orphans,
 * re-attaching when anchors move (B3), and repairing adjacency based on position.
 * Note that styling and React portals (e.g., adoptedStyleSheets) are NOT covered
 * in these tests and require a real browser (see CONTRIBUTING.md for verification).
 */

// Flush MutationObserver callback → queued sweep microtask → DOM settle.
const sweep = () => new Promise((resolve) => setTimeout(resolve, 0));

const sat = (el: Element | null): boolean => el?.tagName.toLowerCase() === SATELLITE_TAG;

afterEach(async () => {
  document.body.replaceChildren(); // removing anchors triggers the sweep to reap satellites
  await sweep();
});

describe('satellite lifecycle', () => {
  it('inserts the satellite as the anchor next sibling (default afterend)', () => {
    const anchor = document.createElement('p');
    document.body.append(anchor);
    createSatellite(anchor, null);
    expect(sat(anchor.nextElementSibling)).toBe(true);
  });

  it('destroys an orphaned satellite when its anchor is removed', async () => {
    const anchor = document.createElement('p');
    document.body.append(anchor);
    createSatellite(anchor, null);
    expect(document.querySelectorAll(SATELLITE_TAG)).toHaveLength(1);

    anchor.remove();
    await sweep();
    expect(document.querySelectorAll(SATELLITE_TAG)).toHaveLength(0);
  });

  it('reaps satellites when the entire document element is replaced', async () => {
    const original = document.documentElement;
    const anchor = document.createElement('p');
    document.body.append(anchor);
    const satellite = createSatellite(anchor, null);
    const replacement = document.createElement('html');
    replacement.append(document.createElement('body'));
    try {
      original.remove();
      document.append(replacement);
      await sweep();
      expect(satellite.hostElement.parentNode).toBeNull();
    } finally {
      replacement.remove();
      document.append(original);
      satellite.destroy();
    }
  });

  it('re-attaches the satellite when the anchor is moved (B3)', async () => {
    const anchor = document.createElement('p');
    const otherParent = document.createElement('section');
    document.body.append(anchor, otherParent);
    createSatellite(anchor, null);

    otherParent.append(anchor); // re-parent the anchor, keeping it connected
    expect(sat(anchor.nextElementSibling)).toBe(false); // left behind, pre-sweep
    await sweep();
    expect(sat(anchor.nextElementSibling)).toBe(true); // followed to new location
    expect(document.querySelectorAll(SATELLITE_TAG)).toHaveLength(1); // moved, not recreated
  });

  it('repairs adjacency when a node is inserted between anchor and satellite', async () => {
    const anchor = document.createElement('p');
    document.body.append(anchor);
    createSatellite(anchor, null);

    anchor.insertAdjacentElement('afterend', document.createElement('span')); // intruder
    expect(sat(anchor.nextElementSibling)).toBe(false);
    await sweep();
    expect(sat(anchor.nextElementSibling)).toBe(true);
  });

  it('honors a non-default position and repairs it (beforebegin)', async () => {
    const anchor = document.createElement('p');
    document.body.append(anchor);
    createSatellite(anchor, null, { position: 'beforebegin' });
    expect(sat(anchor.previousElementSibling)).toBe(true);

    anchor.insertAdjacentElement('beforebegin', document.createElement('span')); // intruder before
    expect(sat(anchor.previousElementSibling)).toBe(false);
    await sweep();
    expect(sat(anchor.previousElementSibling)).toBe(true);
  });

  it('settles when several satellites share one anchor and position', async () => {
    const anchor = document.createElement('p');
    const tail = document.createElement('span');
    document.body.append(anchor, tail);
    const first = createSatellite(anchor, null);
    const second = createSatellite(anchor, null);
    let moves = 0;
    const observer = new MutationObserver((records) => {
      moves += records.filter((record) => record.addedNodes.length > 0).length;
    });
    observer.observe(document.body, { childList: true });
    for (let round = 0; round < 5; round++) await sweep();
    expect(moves).toBe(0);
    // Both stay adjacent as one run directly after the anchor.
    const run = [anchor.nextElementSibling, anchor.nextElementSibling?.nextElementSibling];
    expect(new Set(run)).toEqual(new Set([first.hostElement, second.hostElement]));

    // A node inserted into the run is repaired once, then it settles again.
    anchor.after(document.createElement('i'));
    for (let round = 0; round < 5; round++) await sweep();
    observer.disconnect();
    expect(sat(anchor.nextElementSibling)).toBe(true);
    expect(sat(anchor.nextElementSibling!.nextElementSibling)).toBe(true);
    expect(moves).toBeLessThanOrEqual(3);
  });

  it.each(['beforebegin', 'afterbegin', 'beforeend', 'afterend'] as const)(
    'preserves the initial DOM order across partial displacement and relocation (%s)',
    async (position) => {
      const anchor = document.createElement('section');
      const destination = document.createElement('main');
      document.body.append(anchor, destination);
      const handles = Array.from({ length: 3 }, () => createSatellite(anchor, null, { position }));
      const hosts = () => [...document.querySelectorAll(SATELLITE_TAG)];
      const initial = hosts();
      const middle = handles[1]!.hostElement;
      destination.append(middle);
      await sweep();
      expect(hosts().map((host) => initial.indexOf(host))).toEqual([0, 1, 2]);
      destination.append(anchor);
      await sweep();
      expect([...destination.querySelectorAll(SATELLITE_TAG)].map((host) => initial.indexOf(host))).toEqual([0, 1, 2]);
    }
  );

  it('does not hang when other code insists on the same spot, and catches up once it stops', async () => {
    const anchor = document.createElement('p');
    const rival = document.createElement('i');
    document.body.append(anchor);
    const { hostElement } = createSatellite(anchor, null);
    let rivalMoves = 0;
    const observer = new MutationObserver(() => {
      if (anchor.nextElementSibling === rival) return;
      // Safety net: without a limit in the registry this would never yield.
      if (++rivalMoves > 200) return observer.disconnect();
      anchor.after(rival);
    });
    observer.observe(document.body, { childList: true });
    anchor.after(rival);
    for (let round = 0; round < 5; round++) await sweep();
    expect(rivalMoves).toBeGreaterThan(0);
    expect(rivalMoves).toBeLessThan(20);
    expect(hostElement.isConnected).toBe(true);

    observer.disconnect();
    await vi.waitFor(() => expect(anchor.nextElementSibling).toBe(hostElement), { timeout: 2000 });
  });

  it('continues reaping dead satellites even when re-attaching another satellite throws', async () => {
    const badAnchor = document.createElement('p');
    const deadAnchor = document.createElement('p');
    const section = document.createElement('section');
    document.body.append(badAnchor, deadAnchor, section);
    createSatellite(badAnchor, null);
    createSatellite(deadAnchor, null);

    vi.spyOn(badAnchor, 'insertAdjacentElement').mockImplementation(() => {
      throw new DOMException('cannot insert', 'NoModificationAllowedError');
    });
    section.append(badAnchor);
    deadAnchor.remove();

    await sweep();
    expect(document.querySelectorAll(SATELLITE_TAG)).toHaveLength(0);
  });
});
