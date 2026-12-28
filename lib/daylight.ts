export function daylight(hour: number) {
  if (hour < 5 || hour >= 21) return {name:'Night',sky:'#192F47',orb:'#FFF2CE',far:'#47607B',near:'#344E69'};
  if (hour < 11) return {name:'Morning',sky:'#123E38',orb:'#FFBF86',far:'#86B8A0',near:'#236555'};
  if (hour < 17) return {name:'Afternoon',sky:'#155754',orb:'#FFDC95',far:'#98CBAA',near:'#287468'};
  return {name:'Evening',sky:'#493746',orb:'#FFAD78',far:'#C58C7D',near:'#795665'};
}
