// Supplier-provided EXCEDIO lineup (Google Drive: posters, website description PDFs and
// EXCEDIO_Product_Lineup_Website.xlsx, received 2026-11-18). Order follows the supplier's
// instruction: APEX → ELITE → VISION → CORE → WIDE, then camera kits. Posters are supplier
// marketing images; ELITE TS10 is listed in the workbook but has no photo or copy yet, so it is omitted.
window.EXCEDIO_PRODUCTS=[
{id:'apex-7870',category:'Smart Multimedia',series:'APEX',code:'Model 7870',tier:'Flagship Series',sizes:[9, 10, 12.3, 13], tagline:'2K detail and six-way camera support.',
 images:['apex-7870-9-10.webp','apex-7870-12-3.webp','apex-7870-13.webp'],
 description:'Keep maps and music side by side with split screen. Connect via wireless Apple CarPlay, tune your sound with DSP or send video over USB-C. The 13″ version has a button-free, full-touch front.',
 configurations:[{"sizes":[9,10],"pairs":[[4,64],[6,128],[8,256]]},{"sizes":[12.3],"pairs":[[8,256]]},{"sizes":[13],"pairs":[[4,64],[8,256]]}],
 specs:[["12.3″ designs","BMW, Audi and Mercedes-Benz"],["Android","Android 13"],["Processor","Octa-core"],["Display","2K"],["360° camera","6-way 360° support"]]},
{id:'elite-7865',category:'Smart Multimedia',series:'ELITE',code:'Model 7865',tier:'Premium Series',sizes:[9, 10, 12.3], tagline:'Wireless CarPlay and a choice of displays.',
 images:['elite-7865-9-10.webp','elite-7865-12-3.webp'],
 description:'Choose a dashboard theme and keep navigation beside your music. Wireless Apple CarPlay and built-in DSP let you connect and tune your sound.',
 configurations:[{"sizes":[9,10],"pairs":[[4,64],[6,128],[8,128]]},{"sizes":[12.3],"pairs":[[4,64],[8,128]]}],
 specs:[["12.3″ designs","BMW, Audi and Mercedes-Benz"],["Android","Android 14"],["Processor","Octa-core"],["Display","1K / 2K by variant"],["360° camera","Standard 360° support (not 6-way)"]]},
{id:'vision-t9',category:'Smart Multimedia',series:'VISION',code:'Model T9',tier:'Smart 360 Series',sizes:[9, 10], tagline:'Online maps without a phone hotspot.',
 images:['t9-vision-series.webp'],
 description:'Add a SIM with a data plan to use navigation and streaming through the player’s built-in 4G.',
 configurations:[{"sizes":[9,10],"pairs":[[4,64]]}],
 specs:[["Processor","Octa-core"],["Display","1K"],["360° camera","Supported (compatible cameras required)"],["Connectivity","Built-in 4G (SIM and data plan required)"]]},
{id:'core-t100',category:'Smart Multimedia',series:'CORE',code:'Model T100',tier:'Entry Series',sizes:[9, 10], tagline:'Everyday maps, music and video.',
 images:['t100-core-series.webp'],
 description:'Give your dashboard a simple Android upgrade for daily commutes and weekend drives.',
 configurations:[{"sizes":[9,10],"pairs":[[2,64]]}],
 specs:[["Display","1K"]]},
{id:'wide-t133',category:'Smart Multimedia',series:'WIDE',code:'Model T133',tier:'Large-Screen Value Series',sizes:[9, 10, 12.3], tagline:'More room for maps and music.',
 images:['t133.webp'],
 description:'Use split screen to see your route and music together. Fine-tune the sound with built-in DSP.',
 configurations:[{"sizes":[9,10,12.3],"pairs":[[4,64]]}],
 specs:[["12.3″ designs","BMW, Audi and Mercedes-Benz"],["Display","1K"],["360° camera","Not supported"]]},
{id:'3d-360-camera',category:'360° Vision',series:'3D 360°',code:'Camera System',tier:'Surround View',tagline:'A clearer view in tight parking spaces.',
 images:['360-camera-system.webp'],
 description:'See the front, rear and sides of your car together on a compatible Excedio display.',
 specs:[['Display mode','3D panoramic view'],['Views','Front, rear, left, right'],['Use','Parking, reversing and low-speed manoeuvring'],['Works with','Selected EXCEDIO players (APEX, ELITE, VISION)']]},
{id:'6-way-360-camera',category:'360° Vision',series:'6-WAY 360°',code:'Camera System',tier:'Panoramic View',tagline:'Extra angles along both sides of your car.',
 images:['6-way-360-camera-system.webp'],
 description:'Check the areas beside your mirrors when reversing or navigating narrow streets.',
 specs:[['Camera system','6-way 360° panoramic view'],['Extra function','Side-view / lane-watch assistance'],['Use','Parking, reversing and low-speed manoeuvring'],['Works with','6-way support listed for APEX 7870']]},
// Range overviews based on the two supplied brochures. Images are illustrative.
{
 id:'excedio-range', category:'Smart Multimedia', series:'Excedio', code:'Android Players & Accessories',
 tier:'Multimedia range', sizeLabels:['Standard','Premium','Ultra Wide','Flagship'], sizes:[9, 10, 12.3, 13], tagline:'Choose a screen for your dashboard.',
 images:['excedio-range.webp'],
 description:'Keep directions and music in view on the same screen. Features vary by model. Image for illustration only.',
 specs:[
  ['Connectivity','Wireless CarPlay, Wi-Fi and Bluetooth'],
  ['Navigation & media','GPS navigation, YouTube and split-screen multitasking'],
  ['Display & audio','2K display and DSP sound tuning on selected models'],
  ['Accessory options','360° camera system and 6000K LED headlights']
 ]
},
{
 id:'clif-audio', category:'Car Audio', series:'Clif Designs', code:'Car Audio & Accessories',
 tier:'Audio range', tagline:'Bring out the detail in your music.',
 images:['clif-audio.webp'],
 description:'Pair speakers with an amplifier or explore soundproofing to reduce road noise. Ask which components suit your existing system. Image for illustration only.',
 specs:[
  ['Audio components','Speakers, tweeters and amplifiers'],
  ['Soundproofing','CD-Film10° cabin insulation'],
  ['Other accessories','Dash cameras and LED headlights'],
  ['Installation','Confirm individual components, fit and pricing with your dealer']
 ]
}
];
