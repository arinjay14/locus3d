// Where each fact stands on the covered pages of the police file of case 1: the page, the place as shares of its width and height (left, top, right, bottom), and our English of it.
// `m` finds the sentence of our English reading that says the same, so that every quote in the platform opens the right line. No name, place, date or number is written here.
const R = (p, b, en, m) => ({ p, b, en, m });
export const REG = {
  impact: R(59, [[.155, .378, .745, .4]], 'The accident happened about 2 feet from the west side of the road.', /point of impact is/i),
  impact2: R(60, [[.325, .192, .45, .247]], 'The place of the accident. Distance: 2 feet.', /point of impact is/i),
  width: R(59, [[.68, .322, .8, .342], [.11, .345, .36, .365]], 'The road is about 40 feet wide.', /road is 12\.2 m wide|about 40 feet/i),
  width2: R(60, [[.092, .112, .14, .208]], 'Road, 40 feet wide.', /road is 12\.2 m wide|about 40 feet/i),
  left: R(3, [[.28, .186, .687, .203]], 'On the national highway, while going on the motorcycle on the left side of the road.', /left side of the road\.$|motorcycle was travelling/i),
  oppo: R(3, [[.08, .205, .715, .223], [.08, .224, .402, .24]], 'At about 12:05, the driver of a car that came from the opposite side drove the car very fast and without care.', /car was coming from|very fast and carelessly/i),
  ditch: R(3, [[.475, .239, .73, .256], [.08, .258, .362, .276]], 'The motorcycle and the car overturned and fell into the ditch on the left side of the road.', /into the ditch\.( \[|$)/i),
  ditch2: R(41, [[.275, .68, .755, .699]], 'They fell into the ditch beside the road. The car that caused the accident also fell into the ditch.', /into the ditch\.( \[|$)/i),
  hit: R(41, [[.075, .646, .275, .665], [.455, .648, .755, .667]], 'The car hit the motorcycle.', /front of the car hit|head-on/i),
  bLamp: R(32, [[.59, .374, .752, .389], [.108, .389, .482, .404]], 'The headlight and its dome, the side indicators and the side mirrors of the motorcycle are broken.', /headlamp and both mirrors/i),
  bWheel: R(32, [[.49, .389, .752, .404], [.108, .404, .189, .419]], 'The front wheel of the motorcycle has broken and come off.', /front wheel broken off/i),
  bHandle: R(32, [[.197, .404, .324, .419]], 'The handle is bent.', /handlebar bent/i),
  bShock: R(32, [[.333, .404, .59, .419]], 'The front shock absorbers are broken.', /front shock absorbers/i),
  bTank: R(32, [[.597, .404, .752, .419], [.108, .419, .202, .434]], 'The petrol tank is dented on both sides.', /tank dented/i),
  bBrake: R(32, [[.21, .419, .397, .434]], 'The foot brake lever is bent.'),
  bPipe: R(32, [[.404, .419, .573, .434]], 'The silencer pipe is damaged.'),
  cBump: R(32, [[.185, .506, .474, .52]], 'The bumper of the car is damaged. The radiator is damaged.', /^bumper, bonnet/i),
  cLamp: R(32, [[.48, .504, .752, .519], [.108, .52, .32, .534]], 'The headlights on both sides at the front, and the indicators, are broken.'),
  cGuard: R(32, [[.325, .519, .752, .533], [.108, .534, .195, .549]], 'The mudguards of both front wheels and the side body shields are damaged.'),
  cTyre: R(32, [[.2, .533, .42, .548]], 'The right front wheel has burst.', /right front tyre burst/i),
  cGlass: R(32, [[.426, .532, .705, .547]], 'The front glass of the car is damaged.'),
  cBonnet: R(32, [[.71, .532, .752, .546], [.108, .549, .19, .563]], 'The bonnet is damaged.'),
  cDoor: R(32, [[.379, .546, .711, .561]], 'The lower part of the left doors is scraped.', /scrapes on the left doors/i),
  cBags: R(32, [[.438, .576, .753, .592], [.108, .593, .206, .607]], 'Inside the car, the two front airbags have opened.', /both front airbags open/i),
  brakes: R(64, [[.408, .574, .77, .604]], 'The vehicles were tested without driving them. Their brakes are in good condition.', /brakes of both vehicles/i),
  defect: R(64, [[.408, .601, .77, .63]], 'In my opinion, this accident was not caused by a mechanical defect of these vehicles.', /mechanical defect/i),
  w67place: R(67, [[.235, .189, .745, .205]], 'I was working in our field, which is beside the road.'), w67fast: R(67, [[.1, .226, .745, .241]], 'The driver of a car drove it very fast and without care.'), w67hit: R(67, [[.437, .276, .745, .292]], 'It hit the motorcycle and caused the accident.', /all three say/i), w67ditch: R(67, [[.1, .294, .745, .309], [.1, .31, .55, .326]], 'With the force, the rider, the pillion rider and the motorcycle fell into the ditch beside the road. The car also fell into the ditch.'),
  w68place: R(68, [[.123, .203, .522, .219]], 'I had finished my work and was standing to cross the road.'), w68fast: R(68, [[.403, .221, .77, .236], [.123, .239, .41, .254]], 'The driver of a car drove it very fast and without care.'), w68hit: R(68, [[.123, .29, .407, .305]], 'It hit the motorcycle and caused the accident.', /all three say/i), w68ditch: R(68, [[.412, .29, .77, .305], [.123, .308, .77, .322], [.123, .325, .204, .34]], 'With the force, the rider, the pillion rider and the motorcycle fell into the ditch beside the road. The car also fell into the ditch.'),
  w69place: R(69, [[.24, .206, .754, .222], [.108, .224, .162, .239]], 'I had gone to our field, beside the road, for work.'), w69fast: R(69, [[.108, .242, .754, .258]], 'The driver of a car drove it very fast and without care.'), w69hit: R(69, [[.446, .293, .754, .309]], 'It hit the motorcycle and caused the accident.', /all three say/i), w69ditch: R(69, [[.108, .311, .754, .327], [.108, .329, .564, .344]], 'With the force, the rider, the pillion rider and the motorcycle fell into the ditch beside the road. The car also fell into the ditch.'),
  skull49: R(49, [[.165, .17, .355, .228]], 'Skull and vertebrae: intact and congested.'), brain49: R(49, [[.59, .17, .73, .228]], 'Brain and spinal cord: intact and congested.'), skull46: R(46, [[.205, .183, .342, .232]], 'Skull and vertebrae: intact and normal.'),
  i48: R(48, [[.31, .783, .84, .822], [.1, .822, .52, .85]], 'Oblique abrasion wound of 3.5 x 1 cm over the right side of the forehead.', /forehead/i),
  i49a: R(49, [[.095, .38, .285, .5]], 'Right 5th, 6th and 7th rib fracture present. Bleeding inside the chest.', /5th to 7th ribs/i),
  i49b: R(49, [[.69, .643, .81, .702]], 'Liver: laceration present.', /laceration of liver/i),
  i50a: R(50, [[.09, .308, .84, .364]], 'Avulsion injury of the right foot, exposing the bone and tendon under it.', /avulsion of the right foot/i),
  i50b: R(50, [[.09, .353, .84, .412]], 'Lacerated wound of 11 x 5 cm over the front of the right leg, lower third.', /11 x 5 cm/i),
  i50c: R(50, [[.09, .403, .84, .458]], 'Lacerated wound of 14 x 12 cm over the front of the right thigh, exposing the muscle under it.', /14 x 12 cm/i),
  i50d: R(50, [[.13, .672, .84, .78]], 'Final opinion: death is due to severe shock and haemorrhage as a result of injury of internal organs.', /severe shock and haemorrhage/i),
  i51a: R(51, [[.1, .135, .86, .192]], 'Lacerated wound of 4 x 1 cm over the pubis, on the right side.', /4 x 1 cm over right lower/i),
  i51b: R(51, [[.11, .23, .86, .27]], 'Fracture of both bones of the right leg (tibia and fibula).', /^(\d+\. )?fracture of right tibia/i),
  i51c: R(51, [[.11, .269, .86, .332]], 'Abrasion wound of 6 x 3 cm over the right elbow, with many small abrasions around it.', /6 x 3 cm/i),
  i51d: R(51, [[.11, .34, .86, .408]], 'Parallel abrasion wounds of 13 x 1, 11 x 1 and 10 x 1 cm over the right upper abdomen.', /three parallel abrasions/i),
  i45a: R(45, [[.44, .783, .84, .82]], 'Fracture of both bones of the right leg.', /^(\d+\. )?fracture of right tibia/i),
  i45b: R(45, [[.07, .824, .42, .858]], 'Right femur fracture present.', /fracture of right femur/i),
  i45c: R(45, [[.44, .815, .84, .855], [.07, .855, .73, .885]], 'Lacerated wound of 10 x 3 cm over the right groin, with injury to the femoral vessels.', /10 x 3 cm/i),
  i47a: R(47, [[.12, .338, .85, .394]], 'Lacerated wounds over the back of the heel, 4 x 1 cm and 5 x 1 cm.', /over the heel/i),
  i47b: R(47, [[.1, .392, .84, .446]], 'Lacerated wound of 3 x 4 x 3 cm over the front of the right thigh.', /3 x 4 x 3 cm/i),
  i47c: R(47, [[.09, .44, .84, .485]], 'Peeling of the skin over the right forearm, upper third, 8 x 4 cm.', /8 x 4 cm/i),
  i47d: R(47, [[.13, .703, .85, .78]], 'Final opinion: hypovolaemic shock after acute haemorrhage due to injury of the femoral vessels, as a result of the road accident.', /bleeding from the femoral/i) };
for (const id in REG) REG[id].id = id;
// a whole page, when the point is what a statement does not say
for (const p of [67, 68, 69]) REG[`w${p}all`] = { id: `w${p}all`, p: 0, page: p, b: [], en: '' };
// the marked lines for one sentence. `pages`: only on these pages of the file, so that the same words of two people stay apart
export const regions = (text, pages) => Object.values(REG).filter(r => r.m?.test(text) && (!pages?.length || pages.includes(r.p)));
export const regionsOn = p => Object.values(REG).filter(r => r.p === p);
