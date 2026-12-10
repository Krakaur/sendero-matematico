export function localSpanishVoice(synth=globalThis.speechSynthesis) {
  return synth?.getVoices().find(v=>v.localService && /^es(?:-|_)/i.test(v.lang));
}
export function narrateLocally(text,onEnd=()=>{}) {
 const synth=globalThis.speechSynthesis,voice=localSpanishVoice(synth);
 if(!voice)return false;
 synth.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.85;
 utterance.onend=onEnd;utterance.onerror=onEnd;synth.speak(utterance);return true;
}

// C22: prefer a local Spanish voice (works offline); when there is none, any
// Spanish voice the system offers (some read online). Returns false if none.
export function narrate(text,onEnd=()=>{}) {
 if(narrateLocally(text,onEnd))return true;
 const synth=globalThis.speechSynthesis,voice=synth?.getVoices().find(v=>/^es(?:-|_)/i.test(v.lang));
 if(!voice)return false;
 synth.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=.85;u.onend=onEnd;u.onerror=onEnd;synth.speak(u);return true;
}
