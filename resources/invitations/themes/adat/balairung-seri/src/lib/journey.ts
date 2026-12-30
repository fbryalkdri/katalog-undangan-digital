/** Sections the camera can visit. Only an unbroken run at the very start of the invitation becomes the journey. */
const VISITED=['cover','greeting','couple','akad','resepsi'];
export function journeyRun(ids:string[]){const end=ids.findIndex(id=>!VISITED.includes(id));return ids.slice(0,end<0?ids.length:end);}

/** The station to fly to. A small scroll is enough: going on means the next station, going back the previous one. */
export function aim(travel:number,heading:number,stations:number,nudge=.03){
  const next=heading>0?Math.ceil(travel-nudge):heading<0?Math.floor(travel+nudge):Math.round(travel);
  return Math.min(stations-1,Math.max(0,next));
}
/** Which station a scroll offset stands for, fractions included. `stops` are the stations' own offsets. */
export function travelAt(top:number,stops:number[]){
  if(top<=stops[0]!)return 0;
  for(let i=1;i<stops.length;i++)if(top<stops[i]!)return i-1+(top-stops[i-1]!)/(stops[i]!-stops[i-1]!);
  return stops.length-1;
}
/** A long text becomes several cards instead of one card in tiny type; it is only ever cut between sentences or words. */
export function pagesOf(text:string,limit=290){
  const pages:string[]=[];let page='';
  for(const sentence of text.trim().split(/(?<=[.!?…;:])\s+|\n{2,}/)){
    for(const piece of sentence.length>limit?sentence.match(new RegExp(`[\\s\\S]{1,${limit}}(?=\\s|$)|\\S+`,'g'))??[]:[sentence]){
      if(page&&page.length+piece.length+1>limit){pages.push(page);page='';}
      page=page?`${page} ${piece.trim()}`:piece.trim();
    }
  }
  if(page)pages.push(page);return pages;
}
export const clamp=(value:number)=>Math.min(1,Math.max(0,value));
export const easeOut=(value:number)=>1-(1-value)**3;
