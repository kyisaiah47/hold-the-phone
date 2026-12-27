import numpy as np
def roundtrip(a):
    x=np.clip(a/32768,-1,1); y=np.round(np.sign(x)*np.log1p(255*abs(x))/np.log(256)*127)/127
    return (np.sign(y)*(np.power(256,abs(y))-1)/255*32767).astype('<i2')
