const KEY = 'time-control:profile';
const VERSION = 1;
let available=true;
const blank=()=>({version:VERSION,settings:null,custom:[],mistakes:[],session:null,sound:false});
export function load() {
  try {
    const raw=localStorage.getItem(KEY);
    if(raw) {
      const data=JSON.parse(raw);
      if(data?.version===VERSION && Array.isArray(data.custom) && Array.isArray(data.mistakes))
        return {...blank(),...data};
    }
  } catch { available=false; }
  return blank();
}
export function save(profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
    available=true;
  } catch { available=false; }
  return available;
}
export function storageReady(){ return available; }
export function reset() {
  const clean=blank();
  save(clean);
  return clean;
}
