export const hoursAt = (environment, now) => {
  const elapsed = environment.clock ? (now-environment.anchor)/3600000 : 0;
  return ((environment.hour+elapsed)%24+24)%24;
};
