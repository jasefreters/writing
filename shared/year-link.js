// Opened from a year page (an address ending in #y5 or #y5-l3): the way back goes to that year's page,
// #y5-l3 opens writing lesson 3 straight away, and the writing menu names the year. Without #y it does nothing.
{
const q = /^#y([3-6])(?:-l(\d+))?$/.exec(location.hash);
if(q){
  const home = new URL('../year-' + q[1] + '/', document.currentScript.src).href;
  addEventListener('click', e => {
    if(!e.target.closest('a.allboards, .bot #home, #home')) return;
    if(typeof renderMenu === 'function' && !e.target.closest('a.allboards')) return; // the writing board's own base button
    e.preventDefault(); e.stopImmediatePropagation(); location.href = home;
  }, true);
  if(typeof renderMenu === 'function'){
    const draw = renderMenu;
    const named = () => {
      const a = document.querySelector('#screen a.allboards'), s = document.querySelector('#screen .brand .sub');
      if(a){ a.textContent = '← Year ' + q[1]; a.href = home; }
      if(s) s.textContent = 'Red Planet Juniors · Year ' + q[1];
    };
    renderMenu = function(){ draw.apply(this, arguments); named(); };
    named();
    if(q[2] >= 1 && q[2] <= 12) openLesson(+q[2]);
  }
}
}
