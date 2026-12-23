/** Fictional host pages in the everyday places Interline is used. The extension supplies every control and translation. */
const base = `*{box-sizing:border-box}body{margin:0;background:#fff;color:#23262b;font:16px/1.6 -apple-system,"Helvetica Neue",sans-serif;overflow:hidden}`;
const page = (lang, title, css, body) =>
  `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${title}</title><style>${base}${css}</style>${body}</html>`;
const no = 'translate="no"';

export function article(s) {
  const a = s.article;
  return page(
    s.source,
    a.site,
    `.top{display:flex;align-items:center;gap:24px;height:50px;padding:0 32px;border-bottom:1px solid #e8e8e4;font-size:13px;color:#5d6066}.top b{font:700 22px Georgia,serif;color:#16181b;margin-inline-end:auto}
main{display:grid;grid-template-columns:1fr 208px;gap:32px;padding:16px 32px}h1{font:600 27px/1.25 Georgia,serif;margin:0 0 10px}article p{font:16.5px/1.48 Georgia,serif;margin:0 0 9px}figure{margin:4px 0 0}figure div{height:290px;border-radius:4px;background:url(/scene.png) 46% 21%/1200px}`,
    `<div class="top" ${no}><b>${a.site}</b>${a.nav.map((n) => `<span>${n}</span>`).join('')}</div><main><div><article><h1>${a.title[0]}</h1>${a.paragraphs.map(([p]) => `<p>${p}</p>`).join('')}</article></div><figure ${no}><div></div></figure></main>`
  );
}

export function guide(s) {
  const g = s.guide;
  return page(
    s.source,
    g.site,
    `.top{height:50px;padding:0 26px;display:flex;align-items:center;font-weight:650;font-size:17px;border-bottom:1px solid #e6e8ec}main{display:grid;grid-template-columns:158px 1fr}nav{padding:16px 12px;border-inline-end:1px solid #e6e8ec;height:400px;font-size:14px}nav span{display:block;padding:6px 14px;border-radius:7px;color:#5a6069}nav span:nth-child(2){background:#eef3fb;color:#23508f;font-weight:600}article{padding:18px 34px;max-width:600px}h1{font-size:25px;line-height:1.25;margin:0 0 9px}p{font-size:17px;line-height:1.55;margin:0 0 10px}`,
    `<div class="top">${g.site}</div><main><nav>${g.nav.map((n) => `<span>${n}</span>`).join('')}</nav><article><h1>${g.title}</h1><p>${g.before}</p><p id="phrase">${g.phrase[0]}</p><p>${g.after}</p></article></main>`
  );
}

const avatar = (name, color) => `<span class="face" style="background:${color}">${name[0]}</span>`;
const faces = ['#b9632f', '#3f6f8f', '#6a7f3c'];
const stroke = (d) =>
  `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const icons = {
  home: stroke('<path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>'),
  search: stroke('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
  chat: stroke('<path d="M20 4H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h3v4l5-4h8a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1z"/>'),
  person: stroke('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'),
  share: stroke('<path d="M4 12v8h16v-8M12 15V3M8 7l4-4 4 4"/>'),
  heart: stroke('<path d="M12 20S3 15 3 8.5A4.5 4.5 0 0 1 12 6.5 4.5 4.5 0 0 1 21 8.5C21 15 12 20 12 20z"/>'),
};
const faceCss = `.face{flex:none;width:44px;height:44px;border-radius:50%;color:#fff;display:grid;place-items:center;font-weight:600;font-size:17px}`;

/** A reply under a public post. */
export function reply(s) {
  const c = s.social;
  return page(
    s.source,
    c.app,
    `${faceCss}main{display:grid;grid-template-columns:72px 1fr 56px;height:380px}nav{padding:16px 0;display:grid;gap:22px;justify-items:center;align-content:start;color:#555c63}nav b{width:34px;height:34px;border-radius:10px;background:#1c6b52;color:#fff;display:grid;place-items:center;font-size:18px}nav svg{width:22px;height:22px}section{border:solid #e7e9ec;border-width:0 1px;padding:14px 24px}.row{display:flex;gap:13px}.name{font-size:16px;font-weight:650;line-height:1.4}.name i{font-style:normal;font-weight:400;color:#6f767d;margin-inline-start:6px}.row p{margin:0 0 8px;font-size:16.5px;line-height:1.4}.photo{height:104px;border-radius:12px;background:url(/scene.png) 50% 33%/760px}.acts{display:flex;gap:40px;color:#646b72;font-size:13.5px;padding:7px 0 9px}.acts span{display:flex;align-items:center;gap:7px}.reply{border-top:1px solid #e7e9ec;margin:0 -24px;padding:12px 24px}#draft{flex:1;font-size:19px;line-height:1.4;min-height:54px;padding-top:8px;outline:0}button{align-self:flex-start;margin-top:3px;border:0;border-radius:20px;background:#1c6b52;color:#fff;font:650 15px/1 inherit;font-family:inherit;padding:12px 20px}`,
    `<main><nav><b>${c.app[0]}</b>${icons.home}${icons.search}${icons.chat}${icons.person}</nav><section><div class="row">${avatar(c.who, faces[0])}<div style="flex:1"><div class="name">${c.who}<i>${c.handle} · ${c.ago}</i></div><p>${c.post}</p><div class="photo"></div><div class="acts"><span>${icons.chat}${c.replies[0]}</span><span>${icons.share}${c.replies[1]}</span><span>${icons.heart}${c.replies[2]}</span></div></div></div><div class="reply row">${avatar('M', faces[1])}<div id="draft" contenteditable spellcheck="false"></div><button>${c.send}</button></div></section><div></div></main>`
  );
}

/** Served in place of youtube.com, because subtitles only start there. It copies none of the site's design. */
export function video(s) {
  const v = s.video;
  const id = 'interline01';
  const track = `https://www.youtube.com/api/timedtext?v=${id}&lang=${s.source}`;
  const response = {
    videoDetails: { videoId: id, title: v.title },
    captions: {
      playerCaptionsTracklistRenderer: {
        captionTracks: [
          { baseUrl: track, languageCode: s.source, vssId: '.' + s.source, name: { simpleText: s.source } },
        ],
        audioTracks: [{ captionTrackIndices: [0] }],
        defaultAudioTrackIndex: 0,
      },
    },
  };
  return page(
    s.source,
    v.title,
    `body{background:#15171a;color:#eceded}main{display:grid;grid-template-columns:1fr 148px;gap:18px;padding:16px 20px}#movie_player{position:relative;width:554px;height:340px;border-radius:12px;overflow:hidden;background:#000}#movie_player video,#movie_player img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.bar{position:absolute;left:16px;right:16px;bottom:13px;height:4px;border-radius:2px;background:#ffffff55}.bar i{display:block;width:34%;height:4px;border-radius:2px;background:#fff}aside div{height:80px;border-radius:9px;background-size:cover;margin-bottom:5px}aside span{display:block;font-size:12.5px;line-height:1.35;margin-bottom:11px;color:#cfd2d5}`,
    `<main><div><div id="movie_player" class="html5-video-player"><video muted loop src="/scene.webm"></video><img src="/scene.png" alt=""><div class="bar"><i></i></div></div></div><aside>${v.next
      .slice(0, 3)
      .map(
        (n, i) =>
          `<div style="background-image:url(/scene.png);background-size:${300 + i * 60}px;background-position:${[8, 88, 52, 30][i]}% ${[12, 70, 45, 90][i]}%"></div><span>${n}</span>`
      )
      .join('')}</aside></main><script>
const p=document.getElementById('movie_player'),R=${JSON.stringify(response)};let on=false;
p.getPlayerResponse=()=>R;p.getAudioTrack=()=>R.captions.playerCaptionsTracklistRenderer.audioTracks[0];p.getOption=(m,o)=>o==='tracklist'?R.captions.playerCaptionsTracklistRenderer.captionTracks:R.captions.playerCaptionsTracklistRenderer.captionTracks[0];p.isSubtitlesOn=()=>on;p.toggleSubtitles=()=>{on=!on;if(on)fetch(${JSON.stringify(track)}+'&fmt=json3')};
p.querySelector('video').play().catch(()=>{});</script>`
  );
}
export const timedText = (s) =>
  JSON.stringify({ events: [{ tStartMs: 0, dDurationMs: 600000, segs: [{ utf8: s.video.cue[0] }] }] });
