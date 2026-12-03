export const palette = ['#dc4051','#f28a73','#f5b159','#fff1ce','#84b992','#197b69','#66bbcd','#427ca7','#8278bc','#df97ba','#e3b957','#cbdce6'];
export const categories = {
  ornaments:['bauble','onion','drop','glitter','matte','cane','cookie','bird','cone','flake','bell','hat','icicle','parcel'],
  lights:['warm','rainbow','twinkle','chase'],
  garlands:['tinsel','beads','holly'],
  snow:['powder','eraser'],
  toppers:['goldStar','silverStar','snowStar'],
  props:['snowman','snowmanS','snowmanL','gifts','giftLarge','lamp','bench','sled','deer','bakery','arch','pine','lantern','wreath','stocking','candles','mail','skates'],
  paint:['paint']
};
export const kinds=Object.values(categories).flat();
export const family=kind=>Object.keys(categories).find(key=>categories[key].includes(kind));
export const scales=[.65,.82,1,1.28,1.62];
