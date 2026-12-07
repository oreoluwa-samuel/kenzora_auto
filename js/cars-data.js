// Loads live available vehicles from Firebase; sample data is used only when Firebase is not configured.
const FB_VER='10.12.2',FB=m=>import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-${m}.js`);
const cl=(u,w)=>u&&String(u).includes('res.cloudinary.com')?String(u).replace('/upload/',`/upload/f_auto,q_auto,w_${w}/`):u;
function norm(v){
  const photos=v.photos||{};
  return {
    ...v,
    odometer:v.odometer??v.miles??0,
    transmission:v.transmission??v.trans??'',
    drivetrain:v.drivetrain??v.drive??'',
    primaryDamage:v.primaryDamage??v.damage??'',
    secondaryDamage:v.secondaryDamage??'',
    cylinders:v.cylinders??v.cyl??'',
    body:v.body??v.bodyStyle??'',
    color:v.color??v.exteriorColor??'',
    before:v.before??photos.before??[],
    after:v.after??photos.after??[],
    vehicleType:v.vehicleType??(v.body==='Truck'?'Truck':'Automobile'),
    stock:v.stock??('KZ-'+v.id),
    status:v.status??'available'
  };
}
async function loadCars(){
  if(typeof FIREBASE_CONFIG==='undefined'||!FIREBASE_CONFIG)return KENZORA_CARS.map(norm);
  try{
    const {initializeApp,getApps}=await FB('app'),{getFirestore,collection,getDocs,query,where}=await FB('firestore');
    const app=getApps().length?getApps()[0]:initializeApp(FIREBASE_CONFIG),db=getFirestore(app);
    const snap=await getDocs(query(collection(db,'cars'),where('status','==','available')));
    return snap.docs.map(d=>norm({...d.data(),id:d.id,sample:false})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  }catch(e){console.error('Kenzora inventory could not be loaded:',e);window.KENZORA_INVENTORY_ERROR=true;return[];}
}
