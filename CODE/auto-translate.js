// Lightweight, non-invasive auto translation helper
// - respects existing localStorage keys `siteLang` and `language`
// - sets both keys when user changes language
// - translates new DOM nodes via MutationObserver

function setLanguage(lang){
    localStorage.setItem("siteLang", lang);
    localStorage.setItem("language", lang);
    if(lang === "en"){
        location.reload();
        return;
    }
    translatePage(lang);
}

async function translateText(text, lang){
    try{
        const res = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${lang}&dt=t&q=${encodeURIComponent(text)}`);
        const data = await res.json();
        return data && data[0] && data[0][0] && data[0][0][0] ? data[0][0][0] : text;
    }catch(e){
        console.error('Translation error', e);
        return text;
    }
}

function shouldTranslate(el){
    if(!el) return false;
    if(el.nodeType === Node.TEXT_NODE) return el.textContent.trim() !== '';
    if(el.nodeType !== Node.ELEMENT_NODE) return false;
    if(el.closest && el.closest('[data-no-translate]')) return false;
    if(el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'NOSCRIPT') return false;
    if(el.hasAttribute && el.hasAttribute('data-no-translate')) return false;
    return true;
}

async function translateNode(node, lang){
    if(!lang || lang === 'en') return;
    if(node.nodeType === Node.TEXT_NODE){
        const txt = node.textContent.trim();
        if(txt){
            const t = await translateText(txt, lang);
            node.textContent = node.textContent.replace(txt, t);
        }
        return;
    }

    if(node.nodeType === Node.ELEMENT_NODE){
        // Translate attributes commonly visible to users
        if(node.placeholder){
            const p = node.placeholder.trim();
            if(p){ node.placeholder = await translateText(p, lang); }
        }
        if(node.value && (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA')){
            // skip translating input values to avoid breaking form data
        }

        // translate direct text children
        for(const child of Array.from(node.childNodes)){
            if(child.nodeType === Node.TEXT_NODE){
                const txt = child.textContent.trim();
                if(txt){
                    const t = await translateText(txt, lang);
                    child.textContent = child.textContent.replace(txt, t);
                }
            }
        }
    }
}

let mutationTimer = null;
function scheduleTranslate(lang){
    if(mutationTimer) clearTimeout(mutationTimer);
    mutationTimer = setTimeout(()=>{ translatePage(lang); }, 250);
}

async function translatePage(lang){
    if(!lang) return;
    if(lang === 'en'){
        location.reload();
        return;
    }

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    const texts = [];
    while(walker.nextNode()){
        const n = walker.currentNode;
        if(n.parentElement && shouldTranslate(n.parentElement) && n.textContent.trim()!=='') texts.push(n);
    }

    for(const tnode of texts){
        await translateNode(tnode, lang);
    }
}

// observe dynamic changes
function startObserver(lang){
    const observer = new MutationObserver(mutations => {
        for(const m of mutations){
            if(m.addedNodes && m.addedNodes.length){
                scheduleTranslate(localStorage.getItem('siteLang') || localStorage.getItem('language'));
                break;
            }
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
}

window.addEventListener('DOMContentLoaded', ()=>{
    const saved = localStorage.getItem('siteLang') || localStorage.getItem('language');
    if(saved && saved !== 'en'){
        translatePage(saved);
    }

    // wire select if present without changing existing handlers
    const sel = document.getElementById('languageSelect');
    if(sel){
        sel.value = localStorage.getItem('siteLang') || localStorage.getItem('language') || sel.value;
        sel.addEventListener('change', function(){ setLanguage(this.value); });
    }

    startObserver();
});