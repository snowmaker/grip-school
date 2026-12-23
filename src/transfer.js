// The sky, mist and glass painters specify their colours in display space.
// In the HDR path transform those swatches back into scene radiance before
// lights bloom and exposure is applied. Leave the direct fallback untouched.
const radianceFactor={value:0};
const radianceShader=`
uniform float fromDisplay;
vec3 swatch(vec3 tint){
 if(fromDisplay==0.)return tint;
 const mat3 toCone=mat3(.64304,.05927,.00596, .31119,.93144,.06393, .04578,.00929,.93012);
 const mat3 fromCone=mat3(1.76474,-.14703,-.03634, -.67578,1.16025,-.16244, -.08896,-.01322,1.19877);
 vec3 x=toCone*pow(max(vec3(0.),tint),vec3(2.2));
 x=clamp(x,.001,.949);
 vec3 a=1.-.983729*x,b=.0245786-.432951*x;
 vec3 light=(sqrt(b*b+4.*a*(.238081*x+.000090537))-b)/(2.*a);
 return max(vec3(0.),fromCone*light)*fromDisplay;
}
`;
