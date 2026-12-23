const $=s=>document.querySelector(s);
let register=false,busy=false;
function mode(value){if(busy)return;register=value;$('#mode-login').setAttribute('aria-pressed',String(!value));$('#mode-register').setAttribute('aria-pressed',String(value));$('#mode-login').classList.toggle('active',!value);$('#mode-register').classList.toggle('active',value);$('#invite-field').hidden=!value;$('#invite').required=value;$('#password').autocomplete=value?'new-password':'current-password';$('#password').minLength=value?12:0;$('#login-submit').textContent=value?'Konto erstellen':'Anmelden';$('#login-error').hidden=true;$('#login-description').textContent=value?'Mit einer persönlichen Einladung und einem Passwort ab 12 Zeichen.':'Melde dich mit deinem persönlichen Konto an.'}
$('#mode-login').addEventListener('click',()=>mode(false));$('#mode-register').addEventListener('click',()=>mode(true));
$('#account-form').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;$('#login-submit').disabled=true;$('#login-error').hidden=true;
 try{const response=await fetch('./api/account/'+(register?'register':'login'),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('#email').value,password:$('#password').value,...(register?{invite:$('#invite').value.trim()}:{})}),signal:AbortSignal.timeout(15000)});
 const result=await response.json();if(!response.ok)throw Error(result.error||'Anmeldung fehlgeschlagen.');location.replace('./?signedin='+Date.now()+'#home')
 }catch(err){$('#login-error').textContent=err.message;$('#login-error').hidden=false}finally{busy=false;$('#login-submit').disabled=false}
});
