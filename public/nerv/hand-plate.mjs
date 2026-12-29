// Right hand, palm toward the reader. The dorsal plate reflects the same outline.
// Coordinates are illustration units. They do not participate in the electrical model.
export const pads=[null,[398,257],[253,73],[172,43],[99,77],[40,152]]
export const bases=[null,[329,338],[245,199],[181,201],[119,211],[66,246]]
const outline=`M103 546 Q108 509 104 481 C101 450 82 428 71 401
 C56 368 55 331 49 301 C46 282 37 254 32 231 L23 194
 C20 176 11 155 17 139 C21 124 38 119 48 130 C58 140 59 156 63 170
 L74 205 Q80 231 86 232 Q92 233 89 212 L83 163
 C80 150 83 145 81 133 L77 98 Q73 70 81 59
 C89 46 105 45 115 58 C123 69 121 91 124 107
 L129 134 C134 145 131 158 133 171 L137 202 Q140 214 147 207
 Q151 203 149 180 L149 132 Q146 122 149 105 L148 66
 C146 47 145 30 150 21 C158 5 178 5 187 17 C196 28 193 48 196 64
 L199 103 C204 116 200 132 201 145 L203 192 Q204 211 210 208
 C216 207 216 186 218 175 L222 142 C222 126 227 120 228 107
 C231 85 228 58 241 47 C250 39 266 43 272 53
 C279 65 274 82 273 100 L270 136 C269 146 271 154 267 170
 L261 223 C258 241 258 261 267 279 Q277 300 294 300
 C311 301 324 285 336 274 C348 264 355 247 370 237
 C383 227 399 225 409 233 Q424 246 414 263
 C404 280 393 286 383 298 L349 344 C334 370 326 399 298 424
 C276 444 266 457 266 479 Q266 508 275 546`
const shadow=`M105 546 C124 484 92 414 97 379 C102 345 109 328 101 294 Q93 251 63 241 L41 148
 L4 123 36 340 72 465 85 550Z M86 243 L85 61 98 44 Q90 78 101 122 L111 181
 Q111 219 131 239 Q112 228 86 243Z M145 223 L145 29 163 5 Q156 46 162 81 L166 172 Q165 208 189 229
 Q166 215 145 223Z M211 221 L225 59 249 39 Q239 72 239 116 L234 197 Q232 221 247 238 Q228 220 211 221Z
 M232 242 C239 303 193 293 189 352 Q184 419 258 450 L214 421 Q142 346 200 288Z
 M233 450 C280 443 309 377 329 348 L383 276 418 245 372 374 283 480 289 546 253 546 Q248 468 233 450Z`
const palm=`M49 279 Q77 252 104 256 M62 288 Q71 276 86 273
 M66 288 C117 244 174 274 217 245 M78 279 Q137 252 178 268
 M70 301 Q89 292 101 290 M98 285 C134 313 195 301 235 258 Q250 246 261 245
 M260 249 C236 246 197 305 191 334 Q182 383 221 423 M250 257 Q177 314 204 383
 M205 396 Q214 412 236 428 M226 331 C249 301 285 319 304 301
 M236 325 Q294 310 310 327 M256 278 Q250 306 274 313 M268 296 Q290 311 308 299
 M207 354 C218 340 227 338 252 333 M217 368 Q230 351 239 350 M266 387 Q255 397 244 397
 M101 314 Q164 351 161 427 M124 315 Q166 334 168 365 M93 329 Q136 351 128 378
 M58 317 Q70 324 73 358 M62 355 Q68 381 81 391 M90 402 Q116 414 146 403
 M115 414 Q145 405 176 417 M153 311 Q172 324 179 359 M172 370 Q181 396 179 425
 M100 448 Q158 462 209 453 Q237 448 265 453 M102 453 Q166 467 191 461
 M107 472 Q170 485 199 474 T265 473 M112 480 Q138 482 151 486 M239 479 Q256 477 267 480
 M169 485 Q177 515 175 546 M198 482 Q188 523 188 546 M245 488 L253 546 M127 488 L125 546`
const back=`M132 458 Q107 341 61 254 M143 452 Q119 359 100 295 Q88 263 87 243
 M123 230 Q142 293 155 387 Q163 423 158 458 M129 229 Q155 321 172 451
 M173 226 Q189 325 181 453 M183 229 Q199 341 194 455
 M241 230 Q217 294 207 446 M250 229 Q227 302 215 448
 M252 275 Q278 333 265 371 M244 431 Q255 358 332 307 M246 443 C278 385 284 358 347 323
 M251 445 Q302 380 325 369 M231 335 Q248 319 261 323 M135 305 C156 332 211 324 225 300
 M69 311 Q98 308 113 343 T180 396 Q204 405 239 385 M114 342 Q144 363 143 407 Q144 436 170 442
 M164 396 Q203 402 190 458 M126 375 Q145 409 116 437 M101 445 Q134 435 152 456
 M111 479 C158 451 221 477 239 461 M141 483 Q174 473 234 480
 M112 473 Q131 481 127 546 M216 477 L224 546 M243 465 Q232 491 259 546 M167 475 L171 546`
// Joint folds, nail beds, and short parallel engraving strokes follow each phalanx.
function finger(x,y,a,width,pip,base,dorsal){
 const w=width
 let marks=''
 for(const [i,h] of [24,pip,base].entries()){
   if(!h)continue
   const r=w*(i===2?1:.9),c=dorsal?-5:6
   for(let j=0;j<(dorsal?6:3);j++){
     const q=r*(1-j*.092),t=h+4*j
     marks+=`M${-q} ${t} q${q} ${c-j} ${q*2} ${(j%3)-1}`
   }
   marks+=`M${-r} ${h-6} q8 -2 16 -1 M${r-10} ${h+12} l8 -3`
 }
 for(let j=0;j<base-12;j+=5) marks+=`M${-w-1} ${j} l${5+2*Math.cos(j/11)} -3.6`
 let nail=dorsal?`<path fill="#f9f5e9" d="M-14 -14 Q0 -21 14 -14 Q16 -4 13 12 Q2 20 -12 13 Q-16 4 -14 -14Z"/>
 <path d="M-12 -10 Q2 -16 13 -10 M-11 12 Q-3 6 10 12 M-9 -6 L-8 6 M-6 -7 L-5 4"/>`:''
 return `<g transform="translate(${x} ${y}) rotate(${a})"><path d="${marks}"/>${nail}</g>`
}
function lines(dorsal){
 const strokes=[]
 for(let i=0;i<20;i++){
   const x=62+i*1.2
   strokes.push(`M${x} ${332+i*3.5} q7 32 35 51 M${208+i*1.8} ${368+i*2} q11 32 33 39`)
 }
 return `<g fill="none" stroke="#473e30" stroke-width="1.6" opacity=".91">
 <path d="${dorsal?back:palm}"/><g opacity=".8" stroke-width="1.24">
 ${finger(34,151,-15,17,63,106,dorsal)}
 ${finger(99,77,-8,20,69,147,dorsal)}
 ${finger(171,43,-3,22,74,170,dorsal)}
 ${finger(253,73,5,21,68,143,dorsal)}
 ${finger(395,251,46,21,0,81,dorsal)}
 <path d="${strokes.join('')}" opacity=".62"/></g></g>`
}
const median=`M220 550 C218 513 219 481 217 450 Q215 407 211 379
 M211 379 Q222 369 246 378 Q279 403 278 374 L280 352
 M211 379 Q220 318 285 325 L331 338
 M211 379 Q227 337 228 269 L229 210
 M211 379 Q215 317 206 280 L207 251
 M211 379 Q192 331 165 301 L147 262`
const distal=`M331 338 Q338 314 372 279 L390 247 M331 338 Q341 345 371 303 L407 260
 M229 210 L238 106 Q240 77 246 58 M228 270 Q255 245 256 200 L267 76
 M207 251 Q228 227 229 195 M207 251 Q193 235 193 202 L187 55
 M147 262 Q157 243 158 217 L157 51 M147 262 Q138 250 134 207 L112 78
 M263 326 Q292 337 297 347 M246 378 Q258 360 257 347 M278 374 L300 367
 M204 536 Q208 488 203 447 Q200 429 177 404 M201 444 Q202 423 216 410`
const ulnar=`M141 550 C142 506 136 476 139 442 Q138 414 133 390
 M133 390 Q117 340 104 296 L93 269 M133 390 Q103 352 79 314 L57 268
 M133 390 Q144 356 184 362 T242 349`
const ulnarTwigs=`M93 269 Q104 238 104 212 L88 76 M93 269 Q87 247 78 218 L52 153
 M57 268 Q37 209 26 151 M173 363 L146 331 M194 363 L163 312 M209 362 L194 328 M230 355 L237 308
 M124 540 Q125 468 115 443 L94 406 M115 443 Q111 430 91 427 M104 294 L107 261`
const radial=`M255 541 C250 486 258 445 272 415 Q291 387 318 339 L368 284
 M272 415 Q277 370 260 346 L242 289 Q236 275 242 240
 M272 415 Q237 365 213 341 L170 266 M213 341 Q160 318 134 263`
const dorsalTwigs=`M242 241 Q232 229 231 200 L235 136 M242 242 Q253 219 258 176 L258 147
 M170 266 L162 211 L160 122 M170 266 Q196 226 192 159 M134 263 L134 201 L124 150
 M318 339 L353 293 L367 266 M272 415 Q258 393 241 395`
const dorsalUlnar=`M115 539 L116 450 Q108 403 98 366 L76 295 L53 225 M98 366 Q109 331 111 286 L124 225
 M76 295 Q56 278 32 193 M111 286 L98 203 M124 225 L145 204`
function nerve(d,ink,w,dash=''){
 return `<g fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${dash||'none'}"><path d="${d}" stroke="#faf6e9" stroke-width="${w+2}"/><path d="${d}" stroke="${ink}" stroke-width="${w}"/></g>`
}
export const colors={median:'#a24121',ulnar:'#086360',radial:'#36568c',neutral:'#302820'}
export function plate(dorsal){
 const {median:m,ulnar:u,radial:r}=colors
 return `<defs>
 <clipPath id="plate-mask"><path d="${outline}"/></clipPath>
 <pattern id="plate-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(48)"><path d="M0 0V6" stroke="#514634" stroke-width="1.7"/></pattern>
 <pattern id="plate-grain" width="8" height="10" patternUnits="userSpaceOnUse"><path d="M2 3h1 M6 8h1" stroke="#5f5643" stroke-width="1.6"/></pattern>
 <linearGradient id="plate-wash" x2=".96" y2=".28"><stop stop-color="#c8bda5"/><stop offset=".18" stop-color="#efe7d5"/><stop offset=".57" stop-color="#fffdf3"/><stop offset="1" stop-color="#e5d9bf"/></linearGradient>
 </defs>
 <g transform="${dorsal?'translate(430 0) scale(-1 1)':'translate(0 0)'}">
 <g clip-path="url(#plate-mask)">
 <rect width="430" height="550" fill="url(#plate-wash)"/><rect width="430" height="550" opacity=".16" fill="url(#plate-grain)"/>
 <path fill="url(#plate-hatch)" d="${shadow}" opacity=".94"/>
 <path d="${outline}" stroke="#554731" fill="none" stroke-width="15" opacity=".12"/>
 ${lines(dorsal)}
 </g>
 <path d="${outline}" fill="none" stroke="#342e22" stroke-width="3.35"/>
 ${dorsal?nerve(dorsalUlnar,u,6)+nerve(radial,r,7)+nerve(dorsalTwigs,r,3.8)+nerve('M202 544 Q196 490 202 458 L197 432',colors.neutral,4,'6 5')
 :nerve(ulnar,u,7)+nerve(ulnarTwigs,u,4)+nerve(median,m,8)+nerve(distal,m,4)+nerve('M255 541 Q250 457 272 415 L300 379',r,5,'8 8')}
 </g>`
}
