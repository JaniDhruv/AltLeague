// Runs inside the page so the WebGL picture and recorded output share one clock.
export async function captureScene({ctx,destination,ms=8350}){
  const canvas=document.getElementById("engineerScene");
  const stream=canvas.captureStream(30);
  stream.addTrack(destination.stream.getAudioTracks()[0].clone());
  const recorder=new MediaRecorder(stream,{mimeType:"video/webm;codecs=vp8,opus",videoBitsPerSecond:4500000});
  const chunks=[];
  recorder.ondataavailable=e=>chunks.push(e.data);
  const done=new Promise(resolve=>recorder.onstop=resolve);
  recorder.start();
  document.getElementById("briefReplay").click();
  await new Promise(resolve=>setTimeout(resolve,ms));
  recorder.stop();
  await done;
  stream.getTracks().forEach(track=>track.stop());
  const blob=new Blob(chunks,{type:"video/webm"});
  const decoded=await ctx.decodeAudioData(await blob.arrayBuffer());
  const samples=decoded.getChannelData(0);
  const speech=samples.findIndex(v=>Math.abs(v)>.06)/decoded.sampleRate;
  const video=document.createElement("video");
  video.src=URL.createObjectURL(blob);
  video.muted=true;
  await video.play();
  const size=[video.videoWidth,video.videoHeight];
  video.pause();
  URL.revokeObjectURL(video.src);
  const file=new FileReader();
  const result=new Promise(resolve=>file.onload=()=>resolve(file.result.split(",")[1]));
  file.readAsDataURL(blob);
  return {size,speech,base64:await result};
}
