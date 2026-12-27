// What a pretend caller says, in order. `cut` means they talk over the helper after that many milliseconds. `want` is what must be on screen after.
export const scripts={
 toilet:[
  {say:"Hi, um, my toilet keeps running. It just never stops."},
  {cut:1500,say:"Hang on, hang on. Which tube do you mean?"},
  {say:"Oh okay. No, the water is well below the top of it.",want:/hose/i},
  {say:"No, that hose is clipped up at the top.",want:/chain/i},
  {say:"Yeah, the chain is pulled really tight.",phase:'cause'},
  {say:"Yes please, let's fix it.",phase:'step'},
  {say:"Okay, it's off. The water stopped.",want:/chain/i},
  {say:"Actually wait, I was wrong before. The end of that hose is down under the water.",want:/hose/i,phase:'cause'},
  {say:"Yes, go ahead.",phase:'step'},
  {say:"Got it, I'm holding the thick tube in the middle.",want:/let go/i},
  {say:"Sorry. Okay, now I have the thin bendy hose.",want:/clip/i},
  {say:"Done, it's clipped on.",want:/quiet/i},
  {say:"Yes, it's gone completely quiet.",phase:'done'}],
 cabinet:[
  {say:"My kitchen cabinet door sticks out further than the one next to it."},
  {say:"No, the hinge doesn't move, it's solid."},
  {say:"No, it's the same height. It just sticks out.",want:/gap/i},
  {say:"No, the gap is even all the way down.",phase:'cause'},
  {say:"Yes, let's do it."},
  {say:"I'm on the front screw, the one near the door.",want:/back|rear/i},
  {say:"Okay, the back one now."},
  {say:"Yes, it moved the right way."},
  {say:"Yes, it lines up.",phase:'done'}],
 sewing:[
  {say:"There's a huge bird's nest of thread under my fabric."},
  {say:"Yes, it's unplugged."},
  {say:"No, it just slides right through, no pull at all."},
  {say:"Yes, let's fix it."},
  {say:"The foot is up and the thread is out."},
  {say:"Okay, it's down the right side and up the left."}]};
