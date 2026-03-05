document.addEventListener("DOMContentLoaded", function(){

    const savedLang = localStorage.getItem("language") || "en";
    loadLanguage(savedLang);

    document.getElementById("languageSelect")?.addEventListener("change", function(){
        const selectedLang = this.value;
        localStorage.setItem("language", selectedLang);
        loadLanguage(selectedLang);
    });

});

function loadLanguage(lang){

    fetch(lang + ".json")
    .then(response => response.json())
    .then(data => {

        document.querySelectorAll("[data-key]").forEach(element => {
            const key = element.getAttribute("data-key");
            if(data[key]){
                element.innerHTML = data[key];
            }
        });

    });
}