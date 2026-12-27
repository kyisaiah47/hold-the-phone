'use strict';
const $ = selector => document.querySelector(selector);
const video = $('video'), canvas = $('canvas'), frame = $('#frame');
const note = $('#note'), original = note.textContent;
let stream, point, request = 0, finding = false;
function stop() {
  stream?.getTracks().forEach(track => track.stop());
  stream = null;
  video.srcObject = null;
}
function closePreview(message = original) {
  request++;
  finding = false;
  $('#part').value = '';
  stop();
  canvas.width = canvas.height = 0;
  point = null;
  draw();
  $('#intro').hidden = false;
  $('#preview').hidden = true;
  note.textContent = message;
  $('#start').disabled = false;
}
function show() {
  $('#intro').hidden = true;
  $('#preview').hidden = false;
  video.hidden = !stream;
  canvas.hidden = !!stream;
  $('h2').textContent = point ? 'Is this the part?' : 'Find a part.';
  $('#hint').textContent = point ? 'Tap again to move the circle.' : 'Name it below or tap the picture.';
  $('#search').hidden = !!point;
  $('#mark').textContent = point ? 'Start over' : 'Circle the center';
  $('#find').disabled = finding;
  $('#part').disabled = finding;
  draw();
}
$('#start').onclick = async () => {
  const id = ++request;
  $('#start').disabled = true;
  note.textContent = 'Allow camera access or choose a photo.';
  try {
    const media = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    if (id !== request) return media.getTracks().forEach(track => track.stop());
    stream = media;
    stream.getVideoTracks()[0].onended = () => { if (stream === media) closePreview('Camera stopped. Try again or choose a photo.'); };
    video.srcObject = media;
    show();
    await video.play();
  } catch {
    if (id === request && !point) closePreview('Camera unavailable. Allow camera access or choose a photo.');
  }
};
$('#choose').onclick = () => { closePreview(); $('input[type=file]').click(); };
function freeze(source, width, height) {
  const ratio = Math.min(1, 2048 / Math.max(width,height));
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
  stop();
}
$('input[type=file]').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const id = ++request;
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (id !== request) return;
    freeze(img,img.naturalWidth,img.naturalHeight);
    show();
  } catch {
    if (id === request) closePreview('Couldn’t open that picture. Try a JPEG or PNG.');
  } finally { URL.revokeObjectURL(url); }
};
function bounds() {
  const w = stream ? video.videoWidth : canvas.width;
  const h = stream ? video.videoHeight : canvas.height;
  const scale = Math.min(frame.clientWidth/w,frame.clientHeight/h);
  return {w:w*scale,h:h*scale,x:(frame.clientWidth-w*scale)/2,y:(frame.clientHeight-h*scale)/2};
}
function mark(x,y) {
  if (stream && !video.videoWidth) return;
  const b = bounds();
  if (x<b.x || x>b.x+b.w || y<b.y || y>b.y+b.h) return;
  if (finding) { request++; finding=false; }
  point = [(x-b.x)/b.w,(y-b.y)/b.h];
  if (stream) freeze(video,video.videoWidth,video.videoHeight);
  show();
}
function draw() {
  const path = [];
  if (point) {
    const b = bounds(), r = Math.min(b.w,b.h)*.12;
    for(let a=-2.2;a<4.75;a+=.12) {
      const k = 1+.13*(a+2.2)/6.95-.05*Math.sin(a*2);
      path.push([b.x+b.w*point[0]+r*k*Math.cos(a)+3*Math.sin(1.7*a),b.y+b.h*point[1]+r*.86*k*Math.sin(a)]);
    }
  }
  document.querySelectorAll('path').forEach(p=>p.setAttribute('d',path.length?'M'+path.join('L'):''));
}
frame.onclick = event => {
  const box = frame.getBoundingClientRect();
  mark(event.clientX-box.left,event.clientY-box.top);
};
$('#mark').onclick = () => point ? closePreview() : mark(frame.clientWidth/2,frame.clientHeight/2);
$('#close').onclick = () => closePreview();
new ResizeObserver(draw).observe(frame);
addEventListener('pagehide',()=>closePreview());
document.addEventListener('visibilitychange',()=>{if(document.hidden && (stream || $('#start').disabled)) closePreview();});

$('#search').onsubmit = async event => {
  event.preventDefault();
  const name = $('#part').value.trim();
  if (!name || finding || point) return;
  if (stream && !video.videoWidth) {
    $('#hint').textContent='Wait for the picture, then try again.';
    return;
  }
  if (stream) freeze(video,video.videoWidth,video.videoHeight);
  const id = ++request;
  finding = true;
  show();
  const update = text => { if (id === request) $('#hint').textContent=text; };
  update('Opening the image model…');
  try {
    const {findPart} = await import('./engine/find.js');
    if (id !== request) return;
    const match = await findPart(canvas,name,n=>update(n===100?'Looking for the part…':'Loading model '+n+'%'));
    if (id !== request) return;
    finding = false;
    if (match) point = [match.x,match.y];
    show();
    update(match ? 'This is a guess. Tap the picture to correct it.' : 'I’m unsure. Try another name or tap the part.');
  } catch {
    if (id !== request) return;
    finding = false;
    show();
    update('Model unavailable. Tap the part to mark it.');
  }
};
