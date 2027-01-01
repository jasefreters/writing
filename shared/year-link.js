// Opened from a year page (an address ending in #y5) or a stage page (#s3): the way back goes to that page, and the
// writing base names the year. Writing always opens at the base. Without #y or #s it does nothing.
{
const q = /^#(?:y([3-6])|s([23]))$/.exec(location.hash);
if(q){
  const name = q[1] ? 'Year ' + q[1] : 'Stage ' + q[2];
  const home = new URL('../' + name.toLowerCase().replace(' ', '-') + '/', document.currentScript.src).href;
  addEventListener('click', e => {
    if(!e.target.closest('a.allboards, #home')) return;
    if(typeof renderMenu === 'function' && !e.target.closest('a.allboards')) return; // the writing board's own base button
    e.preventDefault(); e.stopImmediatePropagation(); location.href = home;
  }, true);
  if(typeof renderMenu === 'function'){
    const draw = renderMenu;
    const named = () => {
      const a = document.querySelector('#screen a.allboards'), s = document.querySelector('#screen .brand .sub');
      if(a){ a.textContent = '← ' + name; a.href = home; }
      if(s) s.textContent = 'Red Planet Juniors · ' + name;
    };
    renderMenu = function(){ draw.apply(this, arguments); named(); };
    named();
  }
}
}
