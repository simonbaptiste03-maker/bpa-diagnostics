(function(){
  'use strict';
  document.documentElement.classList.add('js-ready');

  /* ----- Menu mobile ----- */
  var menuBtn=document.getElementById('menuBtn');
  var mobileNav=document.getElementById('mobileNav');
  function closeMenu(){ mobileNav.hidden=true; menuBtn.setAttribute('aria-expanded','false'); menuBtn.setAttribute('aria-label','Ouvrir le menu'); }
  menuBtn.addEventListener('click',function(){
    var willOpen=mobileNav.hidden;
    mobileNav.hidden=!willOpen;
    menuBtn.setAttribute('aria-expanded',String(willOpen));
    menuBtn.setAttribute('aria-label',willOpen?'Fermer le menu':'Ouvrir le menu');
  });
  mobileNav.querySelectorAll('a').forEach(function(a){ a.addEventListener('click',closeMenu); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape' && !mobileNav.hidden){ closeMenu(); menuBtn.focus(); } });
  document.addEventListener('click',function(e){ if(!mobileNav.hidden && !e.target.closest('header')) closeMenu(); });
  window.addEventListener('resize',function(){ if(!mobileNav.hidden && innerWidth>=1024) closeMenu(); });

  /* ----- Filtre des diagnostics (les fiches sont écrites dans la page) ----- */
  var cards=document.querySelectorAll('#diagGrid .diag-card');
  function applyFilter(f){
    cards.forEach(function(card){
      var tags=card.getAttribute('data-tags').split(' ');
      card.hidden=!(f==='tous' || tags.indexOf(f)>-1);
      card.querySelectorAll('.tag[data-t]').forEach(function(t){ t.hidden=(f!=='tous' && t.getAttribute('data-t')!==f); });
      card.querySelectorAll('[data-v-tous]').forEach(function(el){
        var txt=el.getAttribute('data-v-'+f);
        if(txt===null) txt=el.getAttribute('data-v-tous');
        el.hidden=(txt==='');
        el.textContent=txt;
      });
    });
  }
  document.querySelectorAll('.filter-btn').forEach(function(btn){
    btn.addEventListener('click',function(){
      document.querySelectorAll('.filter-btn').forEach(function(b){ b.setAttribute('aria-pressed','false'); });
      btn.setAttribute('aria-pressed','true');
      applyFilter(btn.getAttribute('data-filter'));
    });
  });

  /* ----- FAQ ----- */
  var faqItems=document.querySelectorAll('.faq-item');
  faqItems.forEach(function(item){
    var q=item.querySelector('.faq-q');
    q.addEventListener('click',function(){
      var isOpen=item.classList.contains('open');
      faqItems.forEach(function(i){ i.classList.remove('open'); i.querySelector('.faq-q').setAttribute('aria-expanded','false'); });
      if(!isOpen){ item.classList.add('open'); q.setAttribute('aria-expanded','true'); }
    });
  });

  /* ----- Formulaire de devis ----- */
  var form=document.getElementById('devisForm');
  var confirmMsg=document.getElementById('confirmMsg');
  var submitBtn=form.querySelector('button[type="submit"]');
  (function(){
    var boxes=form.querySelectorAll('.check-grid input[type="checkbox"]');
    var unsure=boxes[boxes.length-1];
    boxes.forEach(function(c){ c.addEventListener('change',function(){
      if(c===unsure){ if(c.checked) boxes.forEach(function(o){ if(o!==unsure) o.checked=false; }); }
      else if(c.checked){ unsure.checked=false; }
    }); });
  })();
  function val(id){ var el=document.getElementById(id); return el?el.value.trim():''; }
  function telOk(v){
    var d=v.replace(/[\s.\-()\/]/g,'');
    return /^0[1-9]\d{8}$/.test(d) || /^(\+|00)33[1-9]\d{8}$/.test(d) || /^(\+|00)(?!33)\d{8,15}$/.test(d);
  }
  function showMsg(html,isError){
    confirmMsg.innerHTML=html;
    confirmMsg.classList.toggle('error',!!isError);
    confirmMsg.classList.add('show');
    confirmMsg.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  function fieldError(id,msg){
    var el=document.getElementById(id);
    el.setAttribute('aria-invalid','true');
    showMsg(msg,true);
    el.focus();
  }
  form.querySelectorAll('input').forEach(function(el){ el.addEventListener('input',function(){ el.removeAttribute('aria-invalid'); }); });
  function collect(){
    var diags=[];
    form.querySelectorAll('.check-grid input[type="checkbox"]').forEach(function(c){ if(c.checked) diags.push(c.parentNode.textContent.trim()); });
    return {
      'Nom':val('nom'),'Téléphone':val('tel'),'Email':val('email')||'Non renseigné',
      'Type de bien':val('type-bien'),'Transaction':val('transaction'),
      'Date du permis de construire':val('permis')||'Non renseignée',
      'Surface habitable (m²)':val('surface')||'Non renseignée',
      'Commune du bien':val('commune')||'Non renseignée',
      'Copropriété':val('copro'),
      'Installation de gaz':val('gaz'),
      'Installation électrique de plus de 15 ans':val('elec'),
      'Diagnostics souhaités':diags.length?diags.join(', '):'Non précisé',
      'Précisions':val('message')||'—'
    };
  }
  function mailtoFallback(d){
    var body='Bonjour Monsieur Chatard,\n\nJe souhaite obtenir un devis :\n\n'+Object.keys(d).map(function(k){return k+' : '+d[k];}).join('\n')+'\n\nCordialement,';
    return 'mailto:contact@bpa-diagnostics.fr?subject='+encodeURIComponent('Demande de devis — '+d['Nom'])+'&body='+encodeURIComponent(body);
  }
  form.addEventListener('submit',function(e){
    e.preventDefault();
    if(form.querySelector('.hp').value){ return; }
    if(!val('nom')){ fieldError('nom','Merci d\u2019indiquer votre nom pour que Philippe puisse vous rappeler.'); return; }
    if(!val('tel')){ fieldError('tel','Merci d\u2019indiquer votre numéro de téléphone pour que Philippe puisse vous rappeler.'); return; }
    if(!telOk(val('tel'))){ fieldError('tel','Le numéro de téléphone ne semble pas valide. Indiquez 10 chiffres, par exemple 06 12 34 56 78.'); return; }
    var em=document.getElementById('email');
    if(em.value.trim() && !em.checkValidity()){ fieldError('email','L\u2019adresse email ne semble pas valide.'); return; }
    var d=collect();
    var payload=Object.assign({
      _subject:'Nouvelle demande de devis — '+d['Nom']+' ('+d['Transaction']+', '+d['Commune du bien']+')',
      _template:'table',_captcha:'false',_cc:'contact@bpa-diagnostics.fr'
    },d);
    if(val('email')) payload._replyto=val('email');
    submitBtn.disabled=true; var label=submitBtn.textContent; submitBtn.textContent='Envoi en cours…';
    fetch('https://formsubmit.co/ajax/bpa-diagnostics@hotmail.com',{
      method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload)
    }).then(function(r){ return r.json().then(function(j){ return {ok:r.ok,j:j}; }); })
    .then(function(res){
      if(res.ok && String(res.j.success)==='true'){
        form.reset();
        showMsg('<strong>Merci, votre demande a bien été envoyée.</strong> Philippe vous recontacte rapidement pour votre devis.',false);
      } else { throw new Error(res.j && res.j.message); }
    })
    .catch(function(){
      showMsg('L\u2019envoi n\u2019a pas fonctionné. <a href="'+mailtoFallback(d)+'">Cliquez ici pour envoyer votre demande par email</a> ou appelez le <a href="tel:+33625041759">06\u00a025\u00a004\u00a017\u00a059</a>.',true);
    })
    .then(function(){ submitBtn.disabled=false; submitBtn.textContent=label; });
  });

  /* ----- Apparition douce des blocs ----- */
  var reveals=document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
    },{threshold:.12});
    reveals.forEach(function(el){ io.observe(el); });
  } else {
    reveals.forEach(function(el){ el.classList.add('in'); });
  }
})();
