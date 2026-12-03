// One scene unit represents one metre in the miniature village.
export const H = 4;
export const sizes = {
  cottage: H, chalet: .8*H, shop: .9*H, ceiling: .85*H,
  hero: 2.15*H, indoor: .69*H, pineMin: .6*H, pineMax: 1.2*H,
  santa: .45*H, cat: .12*H, bunny: .15*H, penguin: .18*H, robin: .055*H,
  lamp: .75*H, bench: .24*H, sled: .095*H, mail: .30*H, fence: .25*H,
  snowmanS: .30*H, snowman: .45*H, snowmanL: .60*H, gift: .15*H, giftLarge: .20*H,
};
export const heroDiameter = sizes.hero*.75;
export const plinthRadius = heroDiameter/2 + .32*H;
export const treeTip = 3.72; // Height in the needle artist's local coordinate system.
export const slimWidth=.76;
export const secretSize=sizes.gift*.44;
export const discoveryDistance=2.5*H;
export const sizeSteps = [.6,.8,1,1.25,1.5];
export const baubleDiameter = (height,indoor=false)=>height/(indoor?14:22);
export const topperHeight = height=>height/9;
export const taper = fraction=>1.10-.25*Math.max(0,Math.min(1,fraction));
// Convert the authored geometry to the specified ornament height (or globe diameter).
const ornamentModels = {
  cane:[1.6,.51], cookie:[1.35,.46], bird:[1.3,.66], cone:[1.2,.55],
  flake:[1.2,.46], bell:[1,.337], hat:[1,.372], icicle:[1.55,.48], parcel:[.9,.34],
};
export function ornamentScale(kind,diameter) {
  const [multiple,modelSize]=ornamentModels[kind]||[1,.40];
  return diameter*multiple/modelSize;
}
export const propScale = {
  snowmanS:sizes.snowmanS/(1.475*.66), snowman:sizes.snowman/1.475,
  snowmanL:sizes.snowmanL/(1.475*1.38), lamp:sizes.lamp/2.79,
  bench:sizes.bench/1.005, sled:sizes.sled/.37, mail:sizes.mail/1.315,
  gifts:sizes.gift/.72, giftLarge:sizes.giftLarge/(.72*1.5),
  bakery:sizes.shop/.70, pine:sizes.pineMin/2.2, deer:.42*H/1.57,
};
