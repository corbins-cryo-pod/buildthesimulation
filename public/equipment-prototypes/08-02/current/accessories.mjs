// Machine accessory controls from the source-authored geometry. These
// travel/gear limits are conservative virtual assumptions, not calibrated
// hardware specifications. The OEM describes manual tool lift and common
// focus/zoom/pivot/lock; measured cam and optical travel were not recovered.
export const TOOL_LIFTER_PROTECT_UM=15000,TOOL_LIFTER_LEVER_DEG=-12;
export const OPTIC_FOCUS_STEP_M=.0005,OPTIC_FOCUS_MAX_TICKS=12;
export const OPTIC_ZOOM_MAX_TICKS=10,OPTIC_FIELD_DIAMETER_M=.0365,OPTIC_ZOOM_RATIO=6.3;
export const OPTIC_PIVOT_MAX_DEG=3;
const validTick=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
// The actual authored scope objective moves toward the head when pitched
// forward, so the focus range is conditional. Source geometry comparison
// of lower optical parts and the head over 0–15mm lift supports these
// deliberately conservative combinations. No OEM travel claimed.
export const minFocusTick=pitch=>pitch<=0?-6:pitch===1?-2:pitch===2?0:4;
export const defaultOptics=()=>({focusTick:0,zoomTick:0,pitchDeg:0,yawDeg:0,pivotLocked:true});
export const opticsOf=s=>s?.optics??defaultOptics();
export const toolLiftedOf=s=>s?.toolLifted===true;
export const validOptics=x=>!!x&&validTick(x.focusTick,-OPTIC_FOCUS_MAX_TICKS,OPTIC_FOCUS_MAX_TICKS)&&validTick(x.zoomTick,0,OPTIC_ZOOM_MAX_TICKS)&&
 validTick(x.pitchDeg,-OPTIC_PIVOT_MAX_DEG,OPTIC_PIVOT_MAX_DEG)&&validTick(x.yawDeg,-OPTIC_PIVOT_MAX_DEG,OPTIC_PIVOT_MAX_DEG)&&
 x.focusTick>=minFocusTick(x.pitchDeg)&&typeof x.pivotLocked==='boolean';
export const fieldDiameterM=s=>OPTIC_FIELD_DIAMETER_M/OPTIC_ZOOM_RATIO**(opticsOf(s).zoomTick/OPTIC_ZOOM_MAX_TICKS);
