const E=require("./engine.js"),assert=require("assert");
global.window={};require("./kb.js");const V=window.KB.vehicles;
const f=(o)=>E.quote(Object.assign({type:"one",days:1,hour:6,mult:1},o));
assert.equal(f({cat:"SEDAN",km:190,tolls:250}).total,2959);                    // TC-F1
assert.equal(f({cat:"SUV",km:780,hour:23,mult:1.1,tolls:1450,permit:600,coupon:"SAFAR500"}).total,18367); // Ex.2
assert.equal(f({cat:"SEDAN",type:"round",days:2,km:1180,waitMin:25,tolls:1900,permit:800}).total,17846);  // Ex.3
assert.equal(E.waiting(25),45);                                                // TC-F2
assert.equal(E.surge(5),1.8); assert.equal(E.surge(1.8,E.CFG,0.05),1.33);      // TC-F3
assert.equal(E.chargeableKm("round",300,2),500);                               // TC-F4
const r={pax:4,small:0,medium:0,large:0,special:[]};
assert.equal(E.eligible("SEDAN",{...r,pax:5}).reason,"PAX");                   // TC-V1
assert.equal(E.eligible("HATCHBACK",{...r,pax:3,medium:2,large:1}).reason,"LUGGAGE"); // TC-V2
assert.equal(E.eligible("SEDAN",{...r,medium:2,large:1,special:["wheelchair"]}).ok,false); // TC-V3
assert(E.eligible("SUV",{...r,medium:2,large:1,special:["wheelchair"]}).ok);
assert(!E.findVehicles(V,"SUV",["MP","MH"],"2026-12-10").some(v=>v.id=="V2")); // TC-P1
assert.equal(E.cancelFee({base:300,distance:2280},30,false),0);                // TC-C1
console.log("Sab SRS test pass");
