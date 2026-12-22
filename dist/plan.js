/* Apartment 22. All trace points refer to the supplied 914 x 1280 sheet.
   Read the sheet clockwise: (sheet Y, sheet X) -> (1206 - Y, X - 115).
   Elevations and depths in the renderer use the same drawing units. */
const PLAN = (() => {
  const unit = 0.015; // metres per pixel, fitted to multiple room spans
  const ceilingMetres = 2.80;
  const wallHeight = ceilingMetres / unit;
  const point = (y,x) => [1206-y,x-115];
  const rect = (a,b,c,d) => [1206-b,c-115,1206-a,d-115];
  const openPlan = {bounds:rect(881,1192,129,510),size:'4.65 × 5.70'};
  // The exterior drying recess has no confirmed walking surface.
  const dryingLines = [554,558,562,566,570].map(x=>rect(538,645,x,x+1));
  const walls = [], windows = [], doors = [], floors = [], rails = [], rooms = [];
  const wall = (...s) => walls.push(rect(...s));
  const floor = (kind,...s) => floors.push({kind, bounds:rect(...s)});
  const pane = (kind,...s) => windows.push({kind,bounds:rect(...s)});
  function room(id,name,size,y,x,region,info) {
    rooms.push({id,name,size,anchor:point(y,x),bounds:rect(...region),info});
  }
  function door(y,x,closedY,closedX,openY,openX) {
    doors.push({hinge:point(y,x),closed:point(closedY,closedX),open:point(openY,openX)});
  }
  // Connected slab. The laundry recess beside the bathroom is outside this perimeter.
  floor('base',867,1206,115,531);
  floor('base',550,867,293,550);
  floor('base',51,550,253,550);
  floor('base',44,51,536,638);
  floor('base',51,516,550,638);
  floor('base',664,895,550,638);
  floor('base',867,895,531,550);
  floor('terrace',895,1186,531,670);
  floor('wet',513,671,386,537);
  floor('wet',66,193,266,380);
  // Entry and open living space, including the stepped balcony jamb.
  wall(1192,1206,115,531); wall(952,1192,115,129);
  wall(867,888,115,129); wall(867,881,129,306);
  wall(1114,1192,510,531); wall(873,900,510,531);
  pane('slider',900,1114,510,524);
  door(888,121,952,121,888,185);
  // Stepped return along the corridor.
  wall(550,867,293,306); wall(550,563,253,293);
  wall(51,550,253,266); wall(51,66,266,536); wall(44,66,536,638);
  // Bedroom nearest the kitchen.
  wall(873,881,380,510); wall(873,895,531,638);
  wall(736,873,380,386); wall(671,683,380,386);
  wall(671,679,386,617); wall(833,873,617,638);
  wall(664,727,617,638); pane('window',727,833,617,638);
  door(683,386,736,386,683,439);
  // Shared bathroom and screened laundry drying recess.
  wall(619,671,380,386); wall(513,567,380,386);
  wall(664,671,550,617); wall(627,671,537,550);
  wall(513,533,537,550); pane('bath',533,627,537,550);
  pane('screen',516,664,620,638);
  door(567,386,619,386,567,438);
  // Protected room (Mamad): thicker walls and a smaller window.
  wall(499,513,380,537); wall(499,516,537,638);
  wall(490,499,380,393); wall(293,435,380,393);
  wall(279,293,380,611); wall(279,359,611,638);
  wall(426,499,611,638); pane('protected',359,426,611,638);
  door(489,393,436,393,489,446);
  // Primary bedroom. The entrance opens directly into the sleeping area.
  wall(363,370,266,323); wall(363,370,374,380);
  wall(66,193,380,386); wall(193,200,266,329);
  wall(193,200,375,386); wall(66,119,617,638);
  wall(226,279,617,638); pane('window',119,226,617,638);
  door(363,374,363,323,312,374); door(193,375,193,329,147,375);
  // An unconfirmed edge guard is shown schematically.
  rails.push(rect(1182,1186,531,670),rect(895,1182,666,670),rect(895,899,638,666));
  // These are selection zones in one continuous space, without new partitions.
  room('kitchen','Kitchen','',1074,183,[952,1192,129,231],
    'The kitchen opens onto the dining area. The entrance is alongside the kitchen.');
  room('dining','Dining area','',1074,274,[967,1192,231,324],
    'The dining table belongs between the kitchen and living room. The route from the entrance to the hall stays open beside it.');
  room('living','Living room','',1043,422,[881,1192,324,510],
    'The living room faces the balcony. The dining area connects it to the kitchen.');
  for(const space of rooms)space.shared=openPlan;
  room('balcony','Balcony','4.35 × 2.08',1042,600,[895,1186,531,670],
    'The plan lists approximately 11 m². The visible clear rectangle measures about 9 m². The area convention and perimeter detail need confirmation.');
  room('bed','Bedroom','2.92 × 3.45',782,499,[679,873,386,617],
    'First bedroom off the hall, with a window on the balcony side of the apartment.');
  room('bath','Main bathroom','2.38 × 2.25',593,473,[513,671,386,537],
    'The shared bathroom opens off the hall. Its window faces the screened laundry drying recess (מסתור כביסה).');
  room('laundry','Laundry drying','',590,590,[516,664,550,620],
    'מסתור כביסה is the screened exterior space for hanging wet clothes beside the main bathroom. The lines are schematic. The drawing does not confirm a walkable floor.');
  rooms.at(-1).subtitle='מסתור כביסה';
  room('safe','Protected room','3.10 × 3.25',401,499,[293,499,393,611],
    'Bedroom marked ממ״ד on the sheet. The plan shows a thicker enclosure and a narrow exterior opening. Door and shutter construction require a technical drawing.');
  room('primary','Primary bedroom','3.20 × 3.46',171,497,[66,279,386,617],
    'The bedroom entrance leads directly to the sleeping area and the private bathroom. Dimensions cover the sleeping area only.');
  room('privateBath','Private bathroom','1.90 × 1.70',121,317,[66,193,266,380],
    'The second bathroom opens from the primary bedroom entrance. The plan shows a shower, toilet and basin.');
  room('hall','Hall','',753,342,[370,881,306,380],
    'The clear width varies from roughly 1.10 m to 1.70 m at the step. There is no door separating the hall from the living area.');
  room('bedEntry','Bedroom entrance','',280,318,[200,363,266,380],
    'This is the entrance to the primary bedroom. From here the sleeping area is open and a door leads to the private bathroom.');
  return {unit,ceilingMetres,wallHeight,openPlan,dryingLines,point,rect,walls,windows,doors,floors,rails,rooms};
})();
