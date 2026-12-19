document.addEventListener("DOMContentLoaded", ()=>{
    const asistire = document.getElementById("asistire");
    const noAsistire = document.getElementById("noAsistire");
    const confirmarAsistencia = document.getElementById("confirmarAsistencia");
    const abandonarCampana = document.getElementById("abandonarCampana");

    asistire.addEventListener("click", ()=>{
        confirmarAsistencia.innerHTML = '<strong>Has confirmado tu asistencia</strong>';
        noAsistire.style.display = "none"
        asistire.style.display = "none"


        const datosJSON ={
            idPartida: 3,
            asistencia: true,
        };

        alert(JSON.stringify(datosJSON));
    })


    noAsistire.addEventListener("click", ()=>{
        confirmarAsistencia.innerHTML = '<strong>Has denegado tu asistencia</strong>';
        noAsistire.style.display = "none"
        asistire.style.display = "none"


        const datosJSON ={
            idPartida: 3,
            asistencia: false,
        };

        alert(JSON.stringify(datosJSON));
    })

    abandonarCampana.addEventListener("click", ()=>{
        const confirmar = confirm("¿Estás seguro que quieres abandonar la campaña?")

        if(confirmar){
            const datosJSON ={
                "accion" : "eliminar",
                "campanaId" : 15,
                "confirmado" : true
            };
            alert(JSON.stringify(datosJSON))

            window.location.href = "../html/mis-partidas.html";

        }
    })


})