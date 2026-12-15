/* technology.html is now a compatibility route. Its sections live on products.html:
   #shock -> the shock absorber, #engineering -> the City EV engineering notes. */
(function () {
  var targets = {shock: '#shock', engineering: '#engineering'};
  var hash = location.hash.slice(1);
  location.replace('products.html' + (Object.prototype.hasOwnProperty.call(targets, hash) ? targets[hash] : ''));
})();
