// Loads cars from Firebase when configured; otherwise falls back to the sample cars in vehicles.js
const FB_VER='10.12.2',FB=m=>import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-${m}.js`);
const cl=(u,w)=>u&&u.includes('res.cloudinary.com')?u.replace('/upload/',`/upload/f_auto,q_auto,w_${w}/`):u;
function norm(v){
  if(v.odometer!==undefined)return v;
  return {...v,odometer:v.miles,primaryDamage:v.damage,drivetrain:v.drive,cylinders:v.cyl,vehicleType:v.body==='Truck'?'Truck':'Automobile',estRetail:Math.round(v.price/.68/100)*100,hasKey:'Yes',highlights:'Run and Drive',notes:'',stock:'KZ-'+v.id,before:(v.photos||{}).before||[],after:(v.photos||{}).after||[],status:'available'};
}
async function loadCars(){
  if(typeof FIREBASE_CONFIG==='undefined'||!FIREBASE_CONFIG)return KENZORA_CARS.map(norm);
  try{
    const {initializeApp}=await FB('app'),{getFirestore,collection,getDocs,query,where}=await FB('firestore');
    const db=getFirestore(initializeApp(FIREBASE_CONFIG));
    const snap=await getDocs(query(collection(db,'cars'),where('status','==','available')));
    return snap.docs.map(d=>({...norm({sample:false,...d.data()}),id:d.id})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  }catch(e){console.error(e);return[]}
}
