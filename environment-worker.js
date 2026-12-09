importScripts('environment.js?v=15');
self.onmessage=({data})=>{try{const image=self.WinterEnvironment.decode(data.buffer,data.options);self.postMessage({image},[image.data.buffer]);}catch(error){self.postMessage({error:error.message});}};
