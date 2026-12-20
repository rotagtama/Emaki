document.addEventListener("DOMContentLoaded", ()=>{
    const asistire = document.getElementById("asistire");
    const noAsistire = document.getElementById("noAsistire");
    const confirmarAsistencia = document.getElementById("confirmarAsistencia");
    const abandonarCampana = document.getElementById("abandonarCampana");

    // Ids de la campaña y de la próxima partida: de la URL (campana.html?id=1&partida=3)
    // y, mientras las páginas no se generan con datos, los de prueba de la BD.
    const parametros = new URLSearchParams(location.search);
    const idCampana = Number(parametros.get("id")) || 1;
    const idPartida = Number(parametros.get("partida")) || 3;

    asistire.addEventListener("click", ()=>{
        confirmarAsistencia.innerHTML = '<strong>Has confirmado tu asistencia</strong>';
        noAsistire.style.display = "none"
        asistire.style.display = "none"


        const datosJSON ={
            idPartida: idPartida,
            asistencia: true,
        };

        alert(JSON.stringify(datosJSON, null, 2));
    })


    noAsistire.addEventListener("click", ()=>{
        confirmarAsistencia.innerHTML = '<strong>Has denegado tu asistencia</strong>';
        noAsistire.style.display = "none"
        asistire.style.display = "none"


        const datosJSON ={
            idPartida: idPartida,
            asistencia: false,
        };

        alert(JSON.stringify(datosJSON, null, 2));
    })

    abandonarCampana.addEventListener("click", ()=>{
        const confirmar = confirm("¿Estás seguro que quieres abandonar la campaña?")

        if(confirmar){
            const datosJSON ={
                "accion" : "eliminar",
                "campanaId" : idCampana,
                "confirmado" : true
            };
            alert(JSON.stringify(datosJSON, null, 2))

            window.location.href = "../html/mis-partidas.html";

        }
    })


})