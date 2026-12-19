document.addEventListener("DOMContentLoaded", ()=>{
    const asistire = document.getElementById("asistire");
    const noAsistire = document.getElementById("noAsistire");
    const confirmarAsistencia = document.getElementById("confirmarAsistencia");

    asistire.addEventListener("click", ()=>{
        confirmarAsistencia.innerText = "Has confrimado tu asistencia";
        confirmarAsistencia.style.border = "2px solid var(--error)";
        noAsistire.style.display = "none"
        asistire.style.display = "none"


        const datosJSON ={
            idPartida: 3,
            asistencia: true,
        };

        alert(JSON.stringify(datosJSON));
    })


    noAsistire.addEventListener("click", ()=>{
        confirmarAsistencia.innerText = "Has denegado tu asistencia";
        confirmarAsistencia.style = "2px solid var(--error)";
        noAsistire.style.display = "none"
        asistire.style.display = "none"


        const datosJSON ={
            idPartida: 3,
            asistencai: false,
        };

        alert(datosJSON);
    })


})