const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
// Outlet coordinates are measured on the trimmed tool prints, not their centres.
export const outlets={soil:{u:.86,v:.15,angle:1.68,flip:1},fertilizer:{u:.88,v:.06,angle:1.80,flip:1},water:{u:.91,v:.15,angle:-1.02,flip:-1}};
export function transformToolPoint(pose,u,v){
 const x=(u-.5)*pose.width*pose.flip,y=(v-.5)*pose.height;
 return {x:pose.x+x*Math.cos(pose.rotation)-y*Math.sin(pose.rotation),y:pose.y+x*Math.sin(pose.rotation)+y*Math.cos(pose.rotation)};
}
export function pourPose(key,p,points,from,size,aspect){
 const config=outlets[key],into=smooth(p/.28),away=smooth((p-.78)/.22);
 const turn=smooth((p-.12)/.2)*(1-away),rotation=config.angle*turn;
 const target=points.soil??points.mouth;
 const tip={x:target.x+(key==='water'?1:-1)*points.radius*.34,y:points.mouth.y-Math.max(50,points.radius*1.05)};
 const pose={x:0,y:0,width:size,height:size*aspect,rotation,flip:config.flip};
 const offset=transformToolPoint(pose,config.u,config.v);
 const parked={x:tip.x-offset.x,y:tip.y-offset.y};
 pose.x=from.x+(parked.x-from.x)*into+(from.x-parked.x)*away;
 pose.y=from.y+(parked.y-from.y)*into+(from.y-parked.y)*away;
 return {...pose,outlet:transformToolPoint(pose,config.u,config.v)};
}
export function particlePoint(source,target,t){
 return {x:source.x+(target.x-source.x)*t,y:source.y+(target.y-source.y)*t*t};
}
