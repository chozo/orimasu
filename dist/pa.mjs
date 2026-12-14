// One playback per arrival. Preparation only fetches a local clip, never plays.
// Call announce synchronously inside Start / Next / Retry, including on iOS.
const readings=['しんじゅく','おちゃのみず','あきはばら','あさくさばし','りょうごく'];
export function createPA(player,env=window){
  let prepared=0,current=null;
  function stop(){
    const job=current;
    if(!job)return;
    current=null;
    clearTimeout(job.timer);
    player.onplaying=player.onended=player.onerror=null;
    if(job.utterance){
      job.utterance.onend=job.utterance.onerror=null;
      try{env.speechSynthesis.cancel()}catch{}
    }
    try{player.pause();player.currentTime=0}catch{}
  }
  function prepare(stage){
    if(!readings[stage-1]||typeof player.play!=='function')return;
    if(prepared===stage&&!player.error)return;
    stop();
    prepared=stage;
    try{player.src='./pa/'+stage+'.mp3';player.load()}catch{prepared=0}
  }
  function announce(stage){
    stop();
    const kana=readings[stage-1];
    if(!kana)return;
    prepare(stage);
    const job=current={phase:'loading'};
    const active=()=>job===current;
    function finish(){if(active())stop()}
    function started(){
      if(!active()||job.phase!=='loading')return;
      clearTimeout(job.timer);
      job.phase='clip';
    }
    function fallback(){
      if(!active()||job.phase==='speech')return;
      // A partial clip must not start a second announcement.
      if(job.phase==='clip'||player.currentTime>0){finish();return}
      job.phase='speech';
      clearTimeout(job.timer);
      player.onplaying=player.onended=player.onerror=null;
      try{player.pause()}catch{}
      try{
        const speech=env.speechSynthesis;
        if(!speech||!env.SpeechSynthesisUtterance){finish();return}
        const voices=speech.getVoices?.()||[];
        const japanese=voices.filter(v=>/^ja(?:[-_]|$)/i.test(v.lang));
        if(voices.length&&!japanese.length){finish();return}
        const utterance=job.utterance=new env.SpeechSynthesisUtterance(kana+'に到着です。');
        utterance.lang='ja-JP';
        if(japanese.length)utterance.voice=japanese.find(v=>v.localService)||japanese[0];
        utterance.rate=.98;utterance.volume=1;
        utterance.onend=utterance.onerror=()=>{
          if(active()){job.utterance=null;finish()}
        };
        speech.speak(utterance);
        if(active())job.timer=setTimeout(finish,4000);
      }catch{finish()}
    }
    if(prepared!==stage||player.error){fallback();return}
    // Bound slow media startup to the arrival window, not the rest of play.
    player.onplaying=started;player.onended=finish;player.onerror=fallback;
    job.timer=setTimeout(fallback,900);
    try{player.play()?.then(started,fallback)}catch{fallback()}
  }
  return {announce,prepare,stop,get active(){return !!current}};
}
