// ========================================================
// BLOQUE 1: CONFIGURACIÓN INICIAL Y VISTAS
// ========================================================

// Reemplaza esta URL con tu enlace generado al hacer Deploy en Google
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbwXTfMStmyFURnhjkjUs_AmvG7AQrXj5yJ1KSh7qWWyqNBYhfY6NJwvgEhhVG-b7Ys4zw/exec";

// Añade esta variable global arriba en tu app.js junto a las demás variables globales:
let nombreGlobalSesion = ""; 
let urlMapaZonaGlobal = ""; // 🗺️ Almacena la URL de navegación territorial

let firmaBase64 = ""; // Almacenará el trazo de la firma en formato Base64
let fotoCompletaBase64 = ""; // Foto local capturada
let fotoUrlActual = ""; // URL de la foto en la base de datos

let esModoSuperusuario = false;
let listaBrigadistasGlobal = [];
const FOTO_PLACEHOLDER = "https://postimg.cc";

function irAPantalla(num) {
    document.getElementById('pantalla1').classList.add('hidden');
    document.getElementById('pantalla2').classList.add('hidden');
    document.getElementById('pantalla3').classList.add('hidden');
    document.getElementById('pantalla4').classList.add('hidden');
    document.getElementById('pantalla5').classList.add('hidden');
    document.getElementById('pantalla6')?.classList.add('hidden');
    
    document.getElementById('pantalla' + num).classList.remove('hidden');
}



// Muestra el overlay de procesamiento
function mostrarCarga(texto) {
    document.getElementById('textoCarga').innerText = texto || "Procesando...";
    document.getElementById('pantallaCarga').classList.remove('hidden');
}

// Oculta el overlay de procesamiento
function ocultarCarga() {
    document.getElementById('pantallaCarga').classList.add('hidden');
}
// ========================================================
// BLOQUE 2: VALIDADOR DE IDENTIDAD (ACCESO) - RESTAURADO Y CORREGIDO
// ========================================================

document.getElementById('btnAcceder').addEventListener('click', async () => {
    const curp = document.getElementById('p1_curp').value.trim().toUpperCase();
    if (!curp) return alert('Por favor, ingresa una CURP válida');

    mostrarCarga("Verificando identidad...");

    try {
                // Reemplaza la línea const payloadBuscar = { action: 'buscar', curp: curp }; por:
        const clavesSuper = ["SUPERUSUARIO001", "SUPERUSUARIO002"]; // Mismas claves que en Code.gs
        const esSuper = clavesSuper.includes(curp);
        const payloadBuscar = { action: esSuper ? 'buscar_todos' : 'buscar', curp: curp };

        
        const res = await fetch(WEB_APP_URL, { 
            method: 'POST',
            redirect: 'follow', 
            headers: {
                'Content-Type': 'text/plain;charset=utf-8' 
            },
            body: JSON.stringify(payloadBuscar)
        });

        const datos = await res.json();
        if (datos.is_superuser) {
            esModoSuperusuario = true;
            listaBrigadistasGlobal = datos.brigadistas || [];
            document.getElementById('p5_buscador').value = "";
            renderizarListaSuperusuario(listaBrigadistasGlobal);
            ocultarCarga();
            irAPantalla(5);
            return;
        } else {
            esModoSuperusuario = false;
            configurarBotoneraPantalla3(false);
        }

        if (datos.status === "denied") {
            ocultarCarga();
            alert(`⛔ ACCESO DENEGADO\n\n${datos.message}`);
            return;
        }

        if (document.getElementById('nombre_curp')) {
            document.getElementById('nombre_curp').value = curp;
        }

               if (datos.existe) {
            const nom = datos.nombre ? String(datos.nombre).trim() : ""; 
            
            // => CORRECCIÓN CRÍTICA DE PERSISTENCIA:
            // Guardamos el nombre verificado oficial en la memoria permanente de la sesión
            nombreGlobalSesion = nom;
 
            const mun = datos.municipio ? String(datos.municipio).trim() : "";
            const pue = datos.puesto ? String(datos.puesto).trim() : "";
            const tel = datos.telefono ? String(datos.telefono).trim() : "";
            const zon = datos.zona ? String(datos.zona).trim() : ""; 
            const cor = datos.correo ? String(datos.correo).trim() : "";
            
            fotoUrlActual = datos.foto_url ? String(datos.foto_url).trim() : "";
firmaBase64 = datos.firma_url ? String(datos.firma_url).trim() : "";
// Captura el mapa zonal enviado desde Google Sheets
urlMapaZonaGlobal = datos.url_mapa_zona ? String(datos.url_mapa_zona).trim() : "";

// Configura y condiciona la visibilidad del botón de mapa en la barra inferior
const btnMapaNav = document.getElementById('btnVerMapaZona');
if (btnMapaNav) {
    if (urlMapaZonaGlobal && urlMapaZonaGlobal.startsWith("http")) {
        btnMapaNav.style.display = "flex"; // Se muestra si tiene un enlace válido
    } else {
        btnMapaNav.style.display = "none"; // Se esconde si está vacío
    }
}


            if (document.getElementById('nombre')) document.getElementById('nombre').value = nom;
            if (document.getElementById('municipio')) document.getElementById('municipio').value = mun;
            if (document.getElementById('puesto')) document.getElementById('puesto').value = pue;
            if (document.getElementById('telefono')) document.getElementById('telefono').value = tel;
            if (document.getElementById('zona')) document.getElementById('zona').value = zon;
            if (document.getElementById('correo')) document.getElementById('correo').value = cor;

                       let camposFaltantes = [];
            if (!tel) camposFaltantes.push("Teléfono");
            if (!cor) camposFaltantes.push("Correo");
            
            if (!fotoUrlActual || fotoUrlActual.length < 50) {
                camposFaltantes.push("Fotografía Oficial");
            }
            if (!firmaBase64 || firmaBase64.length < 50) {
                camposFaltantes.push("Firma Digital Obligatoria");
            }

            if (camposFaltantes.length > 0) {
                ocultarCarga();
                alert(`⚠️ PERFIL INCOMPLETO.\n\nCompleta los campos pendientes para desbloquear tu credencial:\n• ${camposFaltantes.join('\n• ')}`);
                
                if (document.getElementById('p2_titulo')) {
                    document.getElementById('p2_titulo').innerText = "Completar Registro";
                }
                document.getElementById('fotoAviso')?.classList.add('hidden');
                
                setTimeout(() => {
                    if (typeof inicializarCanvasFirma === 'function') inicializarCanvasFirma();
                }, 150);
                
                irAPantalla(2); 
                return; 
            }

            if (document.getElementById('credCompleto')) document.getElementById('credCompleto').innerText = (nom || "-").toUpperCase();
            if (document.getElementById('credPuesto')) document.getElementById('credPuesto').innerText = (mun || "-").toUpperCase();
            if (document.getElementById('credZona')) document.getElementById('credZona').innerText = (zon || "-").toUpperCase();
            if (document.getElementById('credIdentificacion')) document.getElementById('credIdentificacion').innerText = curp;
            if (document.getElementById('credFoto')) document.getElementById('credFoto').src = fotoUrlActual;

            
            if (document.getElementById('credTelefono')) {
                document.getElementById('credTelefono').innerText = tel;
            }

            if (tel && tel.trim() !== "") {
                const numeroLimpio = tel.replace(/\s+/g, '');
                if (document.getElementById('btnLlamarBrigadista')) {
                    document.getElementById('btnLlamarBrigadista').href = "tel:" + numeroLimpio;
                    document.getElementById('btnLlamarBrigadista').style.display = "inline-flex";
                }
                if (document.getElementById('btnWhatsappBrigadista')) {
                    document.getElementById('btnWhatsappBrigadista').href = "whatsapp://send?phone=52" + numeroLimpio;
                    document.getElementById('btnWhatsappBrigadista').style.display = "inline-flex";
                }
            } else {
                if (document.getElementById('btnLlamarBrigadista')) document.getElementById('btnLlamarBrigadista').style.display = "none";
                if (document.getElementById('btnWhatsappBrigadista')) document.getElementById('btnWhatsappBrigadista').style.display = "none";
            }
            
            setTimeout(() => {
                if (typeof inicializarCanvasFirma === 'function') inicializarCanvasFirma();
                if (firmaBase64 && firmaBase64.startsWith("data:image")) {
                    document.getElementById('firmaAviso')?.classList.remove('hidden');
                    const imgFirmaPrevia = new Image();
                    imgFirmaPrevia.onload = function() {
                        if (ctxFirma && canvasFirma) {
                            ctxFirma.clearRect(0, 0, canvasFirma.width, canvasFirma.height);
                            ctxFirma.drawImage(imgFirmaPrevia, 0, 0);
                        }
                    };
                    imgFirmaPrevia.src = firmaBase64;
                }
            }, 150);

            ocultarCarga();
            irAPantalla(3);

        } else {
            ocultarCarga();
            alert(`🎉 ¡Validación Exitosa!\n\nCURP localizada en el padrón oficial. Complementa tu perfil para emitir tu credencial.`);
            
            if (document.getElementById('p2_titulo')) {
                document.getElementById('p2_titulo').innerText = "Nuevo Registro";
            }
            document.getElementById('perfilForm')?.reset();
            if (document.getElementById('nombre_curp')) {
                document.getElementById('nombre_curp').value = curp;
            }
            
            if (document.getElementById('nombre')) document.getElementById('nombre').value = datos.nombre_oficial ? String(datos.nombre_oficial).toUpperCase() : "";
            if (document.getElementById('municipio')) document.getElementById('municipio').value = datos.municipio_oficial ? String(datos.municipio_oficial).toUpperCase() : "";
            
            fotoUrlActual = "";
            fotoCompletaBase64 = "";
            firmaBase64 = "";
            document.getElementById('fotoAviso')?.classList.add('hidden');
            document.getElementById('firmaAviso')?.classList.add('hidden');
            
            setTimeout(() => {
                if (typeof inicializarCanvasFirma === 'function') inicializarCanvasFirma();
            }, 150);
            irAPantalla(2);
        }
    } catch (err) {
        console.error(err);
        ocultarCarga();
        alert('Error en el enlace de red con el módulo de acceso. Verifica que la URL del servidor sea correcta.');
    }
});

// ========================================================
// BLOQUE 3: COMPRESIÓN FOTOGRÁFICA Y ENVÍO SINCRO (CORREGIDO)
// ========================================================

// --- EVENTO DE CAPTURA Y COMPRESIÓN DE LA FOTO ---
document.getElementById('inputFoto').addEventListener('change', (e) => {
    const files = e.target.files; 
    
    if (!files || files.length === 0) {
        console.warn("Selección de fotografía cancelada por el usuario.");
        return; 
    }

    mostrarCarga("Comprimiendo fotografía...");
    const reader = new FileReader();
    
    reader.onload = function(evt) {
        const img = new Image();
        img.onload = function() {
            const canvas = document.createElement('canvas');
            canvas.width = 180; 
            canvas.height = 240;
            const ctx = canvas.getContext('2d');
            
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            
            let srcX = 0, srcY = 0, srcW = img.width, srcH = img.height;
            const aspectImg = img.width / img.height;
            const aspectCanv = 180 / 240;
            
            if (aspectImg > aspectCanv) {
                srcW = img.height * aspectCanv;
                srcX = (img.width - srcW) / 2;
            } else {
                srcH = img.width / aspectCanv;
                srcY = (img.height - srcH) / 2;
            }

            try {
                ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, 180, 240);
                fotoCompletaBase64 = canvas.toDataURL('image/jpeg', 0.6);
                
                const aviso = document.getElementById('fotoAviso');
                if (aviso) aviso.classList.remove('hidden');
                
                const previsualizarFotoForm = document.getElementById('credFoto');
                if (previsualizarFotoForm) {
                    previsualizarFotoForm.src = fotoCompletaBase64;
                }
            } catch (canvasError) {
                console.error("Fallo preventivo en render de canvas:", canvasError);
                fotoCompletaBase64 = evt.target.result;
            } finally {
                ocultarCarga();
            }
        };
        
        img.onerror = function() {
            console.error("Error al configurar objeto de imagen.");
            ocultarCarga();
        };
        img.src = evt.target.result;
    };
    
    reader.onerror = function() {
        console.error("Error leyendo archivo físico.");
        ocultarCarga();
    };
    
    // Inyecta el primer archivo indexado válido en lugar de la lista completa
    reader.readAsDataURL(files[0]);
});

// --- EVENTO SUBMIT DEL FORMULARIO (GUARDAR REGISTRO) ---
document.getElementById('perfilForm').addEventListener('submit', async (e) => {
    e.preventDefault(); 

    const txtTelefono = document.getElementById('telefono')?.value.trim() || "";
    const txtCorreo = document.getElementById('correo')?.value.trim() || "";

    let fotoParaEnviar = fotoUrlActual;
    if (fotoCompletaBase64) {
        fotoParaEnviar = fotoCompletaBase64;
    }

    if (!txtTelefono || !txtCorreo) {
        alert("⚠️ CAMPOS REQUERIDOS:\n\nEs obligatorio ingresar tu teléfono y correo electrónico.");
        return false;
    }

    if (!fotoParaEnviar || fotoParaEnviar.length < 50) {
        alert("⚠️ CAMPOS REQUERIDOS:\n\nEs obligatorio capturar o seleccionar tu fotografía oficial antes de guardar.");
        return false;
    }
    
    if (!firmaBase64 || firmaBase64.length < 50) {
        alert("⚠️ CAMPOS REQUERIDOS:\n\nEs obligatorio escribir tu firma en el recuadro blanco antes de guardar el registro.");
        return false;
    }

    const curp = document.getElementById('nombre_curp').value;
    mostrarCarga("Sincronizando información de brigadista...");

    const txtNombre = document.getElementById('nombre')?.value || "";
    const txtMunicipio = document.getElementById('municipio')?.value || "";
    const txtPuesto = document.getElementById('puesto')?.value || "";
    const txtZona = document.getElementById('zona')?.value || "";


    const payloadCompleto = {
        action: 'guardar',
        curp: curp,
        nombre: txtNombre,
        municipio: txtMunicipio,
        puesto: txtPuesto,
        telefono: txtTelefono,
        zona: txtZona,
        correo: txtCorreo,
        foto_url: fotoParaEnviar,
        fotoCompletaBase64: fotoCompletaBase64,
        firmaBase64: firmaBase64 
    };

    try {
        const res = await fetch(WEB_APP_URL, {
            method: 'POST',
            redirect: 'follow',
            headers: {
                'Content-Type': 'text/plain;charset=utf-8'
            },
            body: JSON.stringify(payloadCompleto)
        });
        const resultado = await res.json();

        if (resultado.status === "success") {
            ocultarCarga();
            alert('🎉 ¡Perfil sincronizado correctamente!');
            
            if (document.getElementById('credCompleto')) document.getElementById('credCompleto').innerText = txtNombre.toUpperCase();
            if (document.getElementById('credPuesto')) document.getElementById('credPuesto').innerText = txtMunicipio.toUpperCase();
            if (document.getElementById('credZona')) document.getElementById('credZona').innerText = txtZona.toUpperCase();
            if (document.getElementById('credIdentificacion')) document.getElementById('credIdentificacion').innerText = curp;
            
            if (document.getElementById('credTelefono')) {
                document.getElementById('credTelefono').innerText = txtTelefono;
            }

            if (txtTelefono && txtTelefono.trim() !== "") {
                const numeroLimpio = txtTelefono.replace(/\s+/g, '');
                if (document.getElementById('btnLlamarBrigadista')) {
                    document.getElementById('btnLlamarBrigadista').href = "tel:" + numeroLimpio;
                    document.getElementById('btnLlamarBrigadista').style.display = "inline-flex";
                }
                if (document.getElementById('btnWhatsappBrigadista')) {
                    document.getElementById('btnWhatsappBrigadista').href = "whatsapp://send?phone=52" + numeroLimpio;
                    document.getElementById('btnWhatsappBrigadista').style.display = "inline-flex";
                }
            } else {
                if (document.getElementById('btnLlamarBrigadista')) document.getElementById('btnLlamarBrigadista').style.display = "none";
                if (document.getElementById('btnWhatsappBrigadista')) document.getElementById('btnWhatsappBrigadista').style.display = "none";
            }
            
            // => CORRECCIÓN DEFINITIVA DE LA IMAGEN EN PANTALLA:
            // Sincronizamos la foto en la credencial ANTES de vaciar la variable de memoria
            if (document.getElementById('credFoto')) {
                if (fotoCompletaBase64 && fotoCompletaBase64.startsWith("data:image")) {
                    document.getElementById('credFoto').src = fotoCompletaBase64;
                } else {
                    document.getElementById('credFoto').src = resultado.foto_url || fotoParaEnviar;
                }
            }
            
            // Una vez inyectado en el HTML, actualizamos y limpiamos las variables globales de forma segura
            fotoUrlActual = resultado.foto_url || fotoParaEnviar;
            fotoCompletaBase64 = ""; 
            
            document.getElementById('fotoAviso')?.classList.add('hidden');
            irAPantalla(3);
        } else {
            ocultarCarga();
            alert('Error: ' + resultado.message);
        }
    } catch (err) {
        console.error(err);
        ocultarCarga();
        alert('Fallo de sincronización con la base de datos central. Verifica tu Deploy en Google Sheets.');
    }
});

// ====================================================================
// BLOQUE 4: CAPTURA DE VARIABLES, RENDER CANVAS HD (FRENTE Y REVERSO)
// ====================================================================

// 🔗 REEMPLAZA ESTA URL CON EL ENLACE DIRECTO DE TU PLANTILLA TRASERA:
const URL_PLANTILLA_REVERSO = "https://i.postimg.cc/j29HgZ06/Whats-App-Image-2026-06-22-at-9-15-36-AM-(2).jpg";

function descargarCanvasPNG(canvas, nombreArchivo) {
    return new Promise((resolve) => {
        canvas.toBlob((blob) => {
            if (!blob) {
                resolve();
                return;
            }
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = nombreArchivo;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            setTimeout(() => {
                URL.revokeObjectURL(url);
                resolve();
            }, 150);
        }, 'image/png', 1.0);
    });
}

document.getElementById('btnDescargarPDF').addEventListener('click', () => {
    mostrarCarga("Generando frente y reverso...");

    const curp = document.getElementById('credIdentificacion').innerText;
    const nombre = document.getElementById('credCompleto').innerText;
    const zona = document.getElementById('credZona').innerText;
    const fotoSrc = document.getElementById('credFoto').src;
    const municipio = document.getElementById('credPuesto').innerText.trim().toUpperCase() || "NO ESPECIFICADO";

    const imgPlantillaFrente = new Image();
    const imgPlantillaReverso = new Image();
    const imgFoto = new Image();
    const imgFirma = new Image();

    let descargasExitosas = 0;
    const totalImagenes = 4;

    function verificarCargas() {
        descargasExitosas++;
        if (descargasExitosas === totalImagenes) {
            setTimeout(construirGraficosGafete, 100);
        }
    }

    imgPlantillaFrente.onload = verificarCargas;
    imgPlantillaReverso.onload = verificarCargas;
    imgFoto.onload = verificarCargas;
    imgFirma.onload = verificarCargas;

    imgPlantillaFrente.onerror = function() {
        console.error("⚠️ Error cargando plantilla frontal.");
        verificarCargas();
    };
    imgPlantillaReverso.onerror = function() {
        console.error("⚠️ Error cargando plantilla trasera.");
        verificarCargas();
    };
    imgFoto.onerror = function() {
        console.error("⚠️ Error cargando fotografía en Canvas.");
        verificarCargas();
    };
    imgFirma.onerror = function() {
        verificarCargas();
    };

    imgPlantillaFrente.crossOrigin = "anonymous";
    imgPlantillaReverso.crossOrigin = "anonymous";
    imgFoto.crossOrigin = "anonymous";
    imgFirma.crossOrigin = "anonymous";

    imgPlantillaFrente.src = "https://i.postimg.cc/fRd3hj21/image-7a69b85c.jpg";
    imgPlantillaReverso.src = URL_PLANTILLA_REVERSO;

    if (typeof fotoCompletaBase64 !== 'undefined' && fotoCompletaBase64 && fotoCompletaBase64.startsWith("data:image")) {
        imgFoto.src = fotoCompletaBase64;
    } else {
        imgFoto.src = fotoSrc;
    }

    imgFirma.src = firmaBase64 || "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

    function crearLienzoPVC() {
        const canvas = document.createElement('canvas');
        canvas.width = 1276;
        canvas.height = 2020;
        const ctx = canvas.getContext('2d');

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        const cardRadius = 60;
        ctx.beginPath();
        ctx.moveTo(cardRadius, 0);
        ctx.lineTo(canvas.width - cardRadius, 0);
        ctx.quadraticCurveTo(canvas.width, 0, canvas.width, cardRadius);
        ctx.lineTo(canvas.width, canvas.height - cardRadius);
        ctx.quadraticCurveTo(canvas.width, canvas.height, canvas.width - cardRadius, canvas.height);
        ctx.lineTo(cardRadius, canvas.height);
        ctx.quadraticCurveTo(0, canvas.height, 0, canvas.height - cardRadius);
        ctx.lineTo(0, cardRadius);
        ctx.quadraticCurveTo(0, 0, cardRadius, 0);
        ctx.closePath();
        ctx.clip();

        return { canvas, ctx };
    }

    function dibujarFotoRecortada(ctx, img, targetX, targetY, targetW, targetH, fotoRadius) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(targetX + fotoRadius, targetY);
        ctx.lineTo(targetX + targetW - fotoRadius, targetY);
        ctx.quadraticCurveTo(targetX + targetW, targetY, targetX + targetW, targetY + fotoRadius);
        ctx.lineTo(targetX + targetW, targetY + targetH - fotoRadius);
        ctx.quadraticCurveTo(targetX + targetW, targetY + targetH, targetX + targetW - fotoRadius, targetY + targetH);
        ctx.lineTo(targetX + fotoRadius, targetY + targetH);
        ctx.quadraticCurveTo(targetX, targetY + targetH, targetX, targetY + targetH - fotoRadius);
        ctx.lineTo(targetX, targetY + fotoRadius);
        ctx.quadraticCurveTo(targetX, targetY, targetX + fotoRadius, targetY);
        ctx.closePath();
        ctx.clip();

        const imgW = img.width || 100;
        const imgH = img.height || 100;
        let srcX = 0, srcY = 0, srcW = imgW, srcH = imgH;
        const aspectoImagen = imgW / imgH;
        const aspectoContenedor = targetW / targetH;

        if (aspectoImagen > aspectoContenedor) {
            srcW = imgH * aspectoContenedor;
            srcX = (imgW - srcW) / 2;
        } else {
            srcH = imgW / aspectoContenedor;
            srcY = (imgH - srcH) / 2;
        }

        ctx.drawImage(img, srcX, srcY, srcW, srcH, targetX, targetY, targetW, targetH);
        ctx.restore();
    }

    async function construirGraficosGafete() {
        try {
            // 1. RENDERIZAR FRENTE
            const frente = crearLienzoPVC();
            const ctxF = frente.ctx;

            if (imgPlantillaFrente.complete && imgPlantillaFrente.naturalWidth > 0) {
                ctxF.drawImage(imgPlantillaFrente, 0, 0, 1276, 2020);
            } else {
                ctxF.fillStyle = "#611232";
                ctxF.fillRect(0, 0, 1276, 2020);
            }

            dibujarFotoRecortada(ctxF, imgFoto, 406, 438, 452, 606, 52);

            const margenIzq = 175;
            const colDerechaX = 720;

            ctxF.textAlign = "left";
            ctxF.fillStyle = "#ddc9a3";
            ctxF.font = "bold 23px 'Segoe UI', Roboto, Arial, sans-serif";
            ctxF.fillText("NOMBRE COMPLETO", margenIzq, 1148);

            ctxF.fillStyle = "#ffffff";
            let tamanoNombre = 44;
            ctxF.font = `800 ${tamanoNombre}px 'Segoe UI', Roboto, Arial, sans-serif`;
            const anchoMaximoNombre = frente.canvas.width - (margenIzq * 2);
            while (ctxF.measureText(nombre).width > anchoMaximoNombre && tamanoNombre > 26) {
                tamanoNombre -= 2;
                ctxF.font = `800 ${tamanoNombre}px 'Segoe UI', Roboto, Arial, sans-serif`;
            }
            ctxF.fillText(nombre, margenIzq, 1202);

            ctxF.fillStyle = "#611232";
            ctxF.font = "bold 25px 'Segoe UI', Roboto, Arial, sans-serif";
            ctxF.fillText("MUNICIPIO", margenIzq, 1292);
            ctxF.fillText("REGIÓN - ZONA", colDerechaX, 1292);

            ctxF.fillStyle = "#111827";
            ctxF.font = "800 42px 'Segoe UI', Roboto, Arial, sans-serif";
            ctxF.fillText(municipio, margenIzq, 1344);
            ctxF.fillText(zona, colDerechaX, 1344);

            ctxF.strokeStyle = "rgba(97, 18, 50, 0.18)";
            ctxF.lineWidth = 2;
            ctxF.beginPath();
            ctxF.moveTo(margenIzq, 1375);
            ctxF.lineTo(frente.canvas.width - margenIzq, 1375);
            ctxF.stroke();

            ctxF.fillStyle = "#611232";
            ctxF.font = "bold 25px 'Segoe UI', Roboto, Arial, sans-serif";
            ctxF.fillText("CURP OFICIAL", margenIzq, 1422);

            ctxF.fillStyle = "#111827";
            ctxF.font = "800 42px 'Segoe UI', Roboto, Arial, sans-serif";
            ctxF.fillText(curp, margenIzq, 1474);

            if (firmaBase64 && firmaBase64.startsWith("data:image")) {
                const firmaW = 360;
                const firmaH = 145;
                ctxF.drawImage(imgFirma, (frente.canvas.width / 2) - (firmaW / 2), 1510, firmaW, firmaH);
            }

            // 2. RENDERIZAR REVERSO
            const reverso = crearLienzoPVC();
            const ctxR = reverso.ctx;

            if (imgPlantillaReverso.complete && imgPlantillaReverso.naturalWidth > 0) {
                ctxR.drawImage(imgPlantillaReverso, 0, 0, 1276, 2020);
            } else {
                ctxR.fillStyle = "#f4f1ea";
                ctxR.fillRect(0, 0, 1276, 2020);
            }

            dibujarFotoRecortada(ctxR, imgFoto, 79, 1586, 215, 289, 16);

            // 3. DESCARGA ESCALONADA (Frente -> Pausa 500 ms -> Reverso)
            await descargarCanvasPNG(frente.canvas, `CREDENCIAL_FRENTE_${curp}.png`);
            await new Promise(resolve => setTimeout(resolve, 500));
            await descargarCanvasPNG(reverso.canvas, `CREDENCIAL_REVERSO_${curp}.png`);

        } catch (errorFatal) {
            console.error("Fallo de renderizado:", errorFatal);
            alert("⚠️ Ocurrió un error al generar las imágenes de la credencial.");
        } finally {
            ocultarCarga();
        }
    }
});



// ========================================================
// BLOQUE EXTRA: CONTROLES INTERNOS Y ÁREA DE FIRMA
// ========================================================

document.getElementById('btnEditarPerfil').addEventListener('click', () => {
    document.getElementById('p2_titulo').innerText = "Modificar Perfil";
    document.getElementById('fotoAviso').classList.remove('hidden');
    document.getElementById('firmaAviso').classList.remove('hidden');
    irAPantalla(2);
});

document.getElementById('btnCerrar').addEventListener('click', () => {
    document.getElementById('p1_curp').value = "";
    firmaBase64 = "";
    fotoCompletaBase64 = "";
    fotoUrlActual = "";
    document.getElementById('fotoAviso').classList.add('hidden');
    document.getElementById('firmaAviso').classList.add('hidden');
    irAPantalla(1);
});

let canvasFirma, ctxFirma;
let enTrazo = false;

function inicializarCanvasFirma() {
    canvasFirma = document.getElementById('canvasFirma');
    if (!canvasFirma) return;
    
    ctxFirma = canvasFirma.getContext('2d');
    const rect = canvasFirma.parentElement.getBoundingClientRect();
    canvasFirma.width = rect.width > 0 ? rect.width : window.innerWidth * 0.9;
    canvasFirma.height = rect.height > 0 ? rect.height : window.innerHeight * 0.6;

    ctxFirma.strokeStyle = "#1e293b"; 
    ctxFirma.lineWidth = 4;           
    ctxFirma.lineCap = "round";       
    ctxFirma.lineJoin = "round";      

    if (canvasFirma.dataset.isInit === "true") return;
    canvasFirma.dataset.isInit = "true";

    function obtenerPosicion(e) {
        const clientX = e.touches && e.touches.length > 0 ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches && e.touches.length > 0 ? e.touches[0].clientY : e.clientY;
        const cRect = canvasFirma.getBoundingClientRect();
        return {
            x: (clientX - cRect.left) * (canvasFirma.width / cRect.width),
            y: (clientY - cRect.top) * (canvasFirma.height / cRect.height)
        };
    }

    function iniciarDibujo(e) {
        e.preventDefault(); 
        enTrazo = true;
        const pos = obtenerPosicion(e);
        ctxFirma.beginPath();
        ctxFirma.moveTo(pos.x, pos.y);
    }

    function dibujar(e) {
        if (!enTrazo) return;
        e.preventDefault(); 
        const pos = obtenerPosicion(e);
        ctxFirma.lineTo(pos.x, pos.y);
        ctxFirma.stroke();
    }

    function detenerDibujo() {
        if (enTrazo) {
            enTrazo = false;
            ctxFirma.closePath();
            firmaBase64 = canvasFirma.toDataURL('image/png');
        }
    }

    canvasFirma.addEventListener('mousedown', iniciarDibujo);
    canvasFirma.addEventListener('mousemove', dibujar);
    canvasFirma.addEventListener('mouseup', detenerDibujo);
    canvasFirma.addEventListener('mouseleave', detenerDibujo);

    canvasFirma.addEventListener('touchstart', iniciarDibujo, { passive: false });
    canvasFirma.addEventListener('touchmove', dibujar, { passive: false });
    canvasFirma.addEventListener('touchend', detenerDibujo);
}

document.getElementById('btnAbrirFirmaModal').addEventListener('click', () => {
    document.getElementById('modalFirmaPantallaCompleta').classList.remove('hidden');
    setTimeout(inicializarCanvasFirma, 100);
});

document.getElementById('btnLimpiarFirma').addEventListener('click', () => {
    if (ctxFirma && canvasFirma) {
        ctxFirma.clearRect(0, 0, canvasFirma.width, canvasFirma.height);
        firmaBase64 = "";
        document.getElementById('firmaAviso').classList.add('hidden');
    }
});
// Manejador para abrir el mapa geográfico de la región asignada
document.getElementById('btnVerMapaZona')?.addEventListener('click', () => {
    if (urlMapaZonaGlobal && urlMapaZonaGlobal.startsWith("http")) {
        window.open(urlMapaZonaGlobal, '_blank');
    } else {
        alert("⚠️ No se encuentra asignada una URL geográfica para esta zona de trabajo.");
    }
});

document.getElementById('btnAceptarFirma').addEventListener('click', () => {
    if (!firmaBase64 || firmaBase64 === "") {
        alert("Por favor, escriba su firma antes de aceptar.");
        return;
    }
    document.getElementById('firmaAviso').classList.remove('hidden');
    document.getElementById('modalFirmaPantallaCompleta').classList.add('hidden');
});

// ========================================================================
// BLOQUE EXTRA: MÓDULO DE CONSULTA ESTADÍSTICA REAL (VCXC)
// ========================================================================
// BUSCA EL INICIO DE TU MÓDULO ESTADÍSTICO EN app.js Y PEGA TU NUEVA URL:
const SCRIPT_ESTADISTICAS_PROPIO = "https://script.google.com/macros/s/AKfycbxV4CTQepygkOEqhv6d74oponWThosOYxL2aIlObc7vh7nmoGjte1ZWoOIUBMMt-8SVPg/exec";

// 📊 NUEVA CONSTANTE: URL de la Web App del libro exclusivo de "Estadísticas" (Pestaña Etapa1)
const SCRIPT_ETAPA1_URL = "https://script.google.com/macros/s/AKfycbxV4CTQepygkOEqhv6d74oponWThosOYxL2aIlObc7vh7nmoGjte1ZWoOIUBMMt-8SVPg/exec";

// BUSCA ESTAS LÍNEAS E INYECTA EL ID DE TU HOJA NUEVA PROPIA:
const GOOGLE_SHEET_ID_PROPIA = "1jkrUSWSOOawoOHz8L9-3A1AH7V0jdmdABEkSYM-GGqM";
const NOMBRE_PESTANA_PROPIA = "Estadisticas"; 


// Disparador esencial para la navegación hacia la Pantalla 4
document.getElementById('btnVerEstadisticas').addEventListener('click', cargarEstadisticasDirectas);

// Botones de salida de la Pantalla 4
document.getElementById('btnEstVolver').addEventListener('click', () => irAPantalla(3));
document.getElementById('btnEstSalir').addEventListener('click', () => {
    document.getElementById('p1_curp').value = "";
    irAPantalla(1);
});

async function cargarEstadisticasDirectas() {
    mostrarCarga("Solicitando descarga de información...");
    
    const rawNombre = document.getElementById('credCompleto')?.innerText || "";
    const nombreFijoGafete = rawNombre.replace(/\s+/g, ' ').trim();
    
    if (!nombreFijoGafete || nombreFijoGafete === "-" || nombreFijoGafete.length < 5) {
        ocultarCarga();
        alert("⚠️ Identidad de brigadista no localizada. Por favor reingresa desde el módulo de acceso inicial.");
        return;
    }

    // Inyectar el nombre del brigadista en el encabezado de la Pantalla 4
    const lblNombreP4 = document.getElementById('p4_nombreBrigadista');
    if (lblNombreP4) {
        lblNombreP4.innerText = nombreFijoGafete.toUpperCase();
    }

    try {
        const respuesta = await fetch(SCRIPT_ESTADISTICAS_PROPIO, {
            method: 'POST',
            redirect: 'follow',
            headers: {
                'Content-Type': 'text/plain;charset=utf-8'
            },
            body: JSON.stringify({
                action: 'metricas',
                nombre: nombreFijoGafete
            })
        });

        if (!respuesta.ok) throw new Error("Fallo de comunicación con el Apps Script privado");
        
        const datosJSON = await respuesta.json();
        
        // 1. Extraer los 4 valores numéricos base de campo de forma segura
        const vEtapa1 = Number(datosJSON.visitas_etapa1) || 0;
        const vEtapa2 = Number(datosJSON.total) || 0;
        const vDerecho = Number(datosJSON.conteo_derechohabientes) || 0;
        const vActualiz = Number(datosJSON.conteo_actualizacion) || 0;
        
        // 2. Extraer el valor base de la AppSN
        const vAppSN = Number(datosJSON.visitas_appsn) || 0;

        // 3. Calcular la suma del grupo de campo
        const sumaTotalCampo = vEtapa1 + vEtapa2 + vDerecho + vActualiz;

        // 4. Calcular la resta (conservando tu lógica actual)
        let restaDiferencia = sumaTotalCampo - vAppSN;
        if (restaDiferencia < 0) {
            restaDiferencia = 0;
        }

        // 5. Inyectar y renderizar de forma exacta cada elemento en el DOM
        if (document.getElementById('p4_totalVisitasEtapa1')) {
            document.getElementById('p4_totalVisitasEtapa1').innerText = vEtapa1;
        }
        if (document.getElementById('estTotal')) {
            document.getElementById('estTotal').innerText = vEtapa2;
        }
        if (document.getElementById('p4_totalDerechohabientes')) {
            document.getElementById('p4_totalDerechohabientes').innerText = vDerecho;
        }
        if (document.getElementById('p4_totalActualizacion')) {
            document.getElementById('p4_totalActualizacion').innerText = vActualiz;
        }
        
               // Inyectar cálculos dinámicos acumulados
        if (document.getElementById('p4_sumaTotalCampo')) {
            document.getElementById('p4_sumaTotalCampo').innerText = sumaTotalCampo;
        }
        if (document.getElementById('p4_totalVisitasAppSN')) {
            document.getElementById('p4_totalVisitasAppSN').innerText = vAppSN;
        }
        if (document.getElementById('p4_restaDiferencia')) {
            document.getElementById('p4_restaDiferencia').innerText = restaDiferencia;
        }
               // Inyectar métricas del día (Total y desglose)
        if (document.getElementById('p4_hoyEstadisticas')) {
            document.getElementById('p4_hoyEstadisticas').innerText = Number(datosJSON.hoy_estadisticas) || 0;
        }
        if (document.getElementById('p4_hoyDerechohabientes')) {
            document.getElementById('p4_hoyDerechohabientes').innerText = Number(datosJSON.hoy_derechohabientes) || 0;
        }
        if (document.getElementById('p4_hoyActualizacion')) {
            document.getElementById('p4_hoyActualizacion').innerText = Number(datosJSON.hoy_actualizacion) || 0;
        }
        if (document.getElementById('p4_visitasHoy')) {
            document.getElementById('p4_visitasHoy').innerText = Number(datosJSON.visitas_hoy) || 0;
        }




        // Renderizado del pie de resumen (si el contenedor existe)
        const contenedor = document.getElementById('contenedorMunicipios');
        if (contenedor) {
            contenedor.innerHTML = `
                <div style="text-align: center; padding: 1rem; color: var(--color-texto-mutado); font-family: sans-serif; font-size: 0.85rem; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase;">
                    📊 Balance Operativo Sincronizado
                </div>
            `;
        }

        ocultarCarga();
        irAPantalla(4);

    } catch (error) {
        console.error("Error consultando el Apps Script propio:", error);
        ocultarCarga();
        irAPantalla(4);
        alert("Se mostraron los datos locales. Algunas métricas remotas no se pudieron extraer en este momento.");
    }
}

// ========================================================================
// MÓDULO SUPERUSUARIO: DIRECTORIO Y VISTA DE PERFIL (PANTALLA 5 -> 3)
// ========================================================================

// Configurar visibilidad de botones en Pantalla 3 según el tipo de usuario
function configurarBotoneraPantalla3(modoSuper) {
    const btnRegresar = document.getElementById('btnRegresarSuperusuario');
    const btnDescargar = document.getElementById('btnDescargarPDF');
    const btnEditar = document.getElementById('btnEditarPerfil');
    const btnCerrar = document.getElementById('btnCerrar');
    const btnMapa = document.getElementById('btnVerMapaZona');
    const btnEst = document.getElementById('btnVerEstadisticas');

    if (modoSuper) {
        // Mostrar: Regresar (a P5), Mapa (si tiene URL) y Estadísticas
        btnRegresar?.classList.remove('hidden');
        btnEst?.classList.remove('hidden');
        
        // Ocultar: Descargar, Modificar Perfil y Salir
        btnDescargar?.classList.add('hidden');
        btnEditar?.classList.add('hidden');
        btnCerrar?.classList.add('hidden');
    } else {
        // Restaurar botonera normal de brigadista
        btnRegresar?.classList.add('hidden');
        btnDescargar?.classList.remove('hidden');
        btnEditar?.classList.remove('hidden');
        btnCerrar?.classList.remove('hidden');
        btnEst?.classList.remove('hidden');
    }

    // El botón de mapa siempre depende de si existe URL válida
    if (btnMapa) {
        if (urlMapaZonaGlobal && urlMapaZonaGlobal.startsWith("http")) {
            btnMapa.style.display = "flex";
        } else {
            btnMapa.style.display = "none";
        }
    }
}

// Renderizar tarjetas en Pantalla 5
function renderizarListaSuperusuario(lista) {
    const contenedor = document.getElementById('p5_listaBrigadistas');
    const contador = document.getElementById('p5_contador');
    if (!contenedor) return;

    contenedor.innerHTML = "";
    if (contador) contador.innerText = lista.length;

    if (lista.length === 0) {
        contenedor.innerHTML = `<p style="text-align: center; color: var(--color-texto-mutado); font-size: 0.85rem; margin-top: 1rem;">No se encontraron coincidencias.</p>`;
        return;
    }

    lista.forEach(brigadista => {
        const item = document.createElement('div');
        item.style.cssText = "background-color: #ffffff; border: 1px solid #e2e8f0; border-left: 4px solid var(--color-guinda); border-radius: 0.5rem; padding: 0.75rem 1rem; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.04); transition: transform 0.15s;";
        
        const estatusColor = (brigadista.foto_url && brigadista.foto_url.length > 50) ? "#059669" : "#d97706";
        const estatusTexto = (brigadista.foto_url && brigadista.foto_url.length > 50) ? "Perfil Completo" : "Datos Incompletos";

        item.innerHTML = `
            <div style="font-size: 0.88rem; font-weight: 800; color: var(--color-texto-oscuro); text-transform: uppercase;">${brigadista.nombre}</div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.25rem; font-size: 0.72rem; color: var(--color-texto-mutado);">
                <span>📍 ${brigadista.municipio || "SIN MUNICIPIO"} | Zona: ${brigadista.zona || "N/A"}</span>
                <span style="color: ${estatusColor}; font-weight: 700;">● ${estatusTexto}</span>
            </div>
        `;

        item.addEventListener('click', () => abrirPerfilDesdeSuperusuario(brigadista));
        contenedor.appendChild(item);
    });
}

// Filtro en tiempo real en Pantalla 5
document.getElementById('p5_buscador')?.addEventListener('input', (e) => {
    const termino = e.target.value.trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const filtrados = listaBrigadistasGlobal.filter(b => {
        const nom = (b.nombre || "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const mun = (b.municipio || "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        return nom.includes(termino) || mun.includes(termino);
    });
    renderizarListaSuperusuario(filtrados);
});

// Cargar datos del brigadista en Pantalla 3 sin exigir campos completos
function abrirPerfilDesdeSuperusuario(b) {
    nombreGlobalSesion = b.nombre || "";
    urlMapaZonaGlobal = b.url_mapa_zona ? String(b.url_mapa_zona).trim() : "";
    fotoUrlActual = (b.foto_url && b.foto_url.length > 50) ? b.foto_url : FOTO_PLACEHOLDER;

    document.getElementById('credCompleto').innerText = (b.nombre || "SIN NOMBRE").toUpperCase();
    document.getElementById('credPuesto').innerText = (b.municipio || "SIN MUNICIPIO").toUpperCase();
    document.getElementById('credZona').innerText = (b.zona || "SIN ZONA").toUpperCase();
    document.getElementById('credIdentificacion').innerText = b.curp || "-";
    document.getElementById('credFoto').src = fotoUrlActual;

    const tel = b.telefono ? String(b.telefono).trim() : "";
    document.getElementById('credTelefono').innerText = tel || "SIN TELÉFONO";

    if (tel !== "") {
        const numeroLimpio = tel.replace(/\s+/g, '');
        document.getElementById('btnLlamarBrigadista').href = "tel:" + numeroLimpio;
        document.getElementById('btnLlamarBrigadista').style.display = "inline-flex";
        document.getElementById('btnWhatsappBrigadista').href = "whatsapp://send?phone=52" + numeroLimpio;
        document.getElementById('btnWhatsappBrigadista').style.display = "inline-flex";
    } else {
        document.getElementById('btnLlamarBrigadista').style.display = "none";
        document.getElementById('btnWhatsappBrigadista').style.display = "none";
    }

    configurarBotoneraPantalla3(true);
    irAPantalla(3);
}

// Botón Regresar (Pantalla 3 -> Pantalla 5)
document.getElementById('btnRegresarSuperusuario')?.addEventListener('click', () => {
    irAPantalla(5);
});

// Botón Cerrar Sesión Superusuario (Pantalla 5 -> Pantalla 1)
document.getElementById('btnP5Salir')?.addEventListener('click', () => {
    esModoSuperusuario = false;
    listaBrigadistasGlobal = [];
    document.getElementById('p1_curp').value = "";
    irAPantalla(1);
});
// ========================================================================
// BLOQUE 1 (PANTALLA 6): VARIABLES, NORMALIZACIÓN Y NAVEGACIÓN
// ========================================================================

let listaEstadisticasGeneralesGlobal = [];
let ordenActualP6 = { columna: 'pendientes', direccion: 'desc' };
let pantallaOrigenSuperusuario = 5; // Controla si el botón "Regresar" de P3 vuelve a P5 o P6

function normalizarCadenaP6(txt) {
    return (txt || "")
        .toString()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toUpperCase();
}

// Botón en Pantalla 5 para abrir Pantalla 6
document.getElementById('btnIrPantalla6')?.addEventListener('click', cargarEstadisticasGenerales);

// Botones de navegación inferior de Pantalla 6
document.getElementById('btnP6Volver')?.addEventListener('click', () => {
    pantallaOrigenSuperusuario = 5;
    irAPantalla(5);
});

document.getElementById('btnP6Salir')?.addEventListener('click', () => {
    esModoSuperusuario = false;
    listaBrigadistasGlobal = [];
    listaEstadisticasGeneralesGlobal = [];
    pantallaOrigenSuperusuario = 5;
    document.getElementById('p1_curp').value = "";
    irAPantalla(1);
});

// Ajustar el botón "Regresar" de Pantalla 3 para volver a P5 o P6 según corresponda
const btnRegresarP3 = document.getElementById('btnRegresarSuperusuario');
if (btnRegresarP3) {
    const nuevoBtnRegresar = btnRegresarP3.cloneNode(true);
    btnRegresarP3.parentNode.replaceChild(nuevoBtnRegresar, btnRegresarP3);
    nuevoBtnRegresar.addEventListener('click', () => {
        irAPantalla(pantallaOrigenSuperusuario);
    });
}
// ========================================================================
// BLOQUE 2 (PANTALLA 6): CONSULTA REMOTA Y TABLA DE MUNICIPIOS (D:I)
// ========================================================================

async function cargarEstadisticasGenerales() {
    mostrarCarga("Descargando estadísticas regionales y por brigadista...");

    try {
        const res = await fetch(SCRIPT_ESTADISTICAS_PROPIO, {
            method: 'POST',
            redirect: 'follow',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'estadisticas_generales' })
        });

        if (!res.ok) throw new Error("Error al conectar con el servidor de estadísticas.");
        const datos = await res.json();

        if (datos.status !== "success") {
            throw new Error(datos.message || "No se pudieron obtener las estadísticas generales.");
        }

        // 1. Renderizar tabla municipal (Columnas D:I de AppSN)
        renderizarTablaMunicipiosP6(datos.municipios || []);

        // 2. Mostrar rango de fechas semanal y fecha de hoy
        const lblRangoSem = document.getElementById('p6_rangoSemanaTexto');
        if (lblRangoSem && datos.rango_semana) {
            lblRangoSem.innerText = datos.rango_semana;
        }

        const lblFechaHoy = document.getElementById('p6_fechaHoyTexto');
        if (lblFechaHoy && datos.fecha_hoy) {
            lblFechaHoy.innerText = datos.fecha_hoy;
        }

        // 3. Cruzar con listaBrigadistasGlobal para incluir a todos los del padrón aunque tengan 0
        const mapaRemoto = {};
        (datos.brigadistas || []).forEach(b => {
            mapaRemoto[normalizarCadenaP6(b.nombre)] = b;
        });

        if (listaBrigadistasGlobal.length > 0) {
            listaEstadisticasGeneralesGlobal = listaBrigadistasGlobal.map(bPadron => {
                const norm = normalizarCadenaP6(bPadron.nombre);
                const metrica = mapaRemoto[norm];
                return {
                    nombre: (bPadron.nombre || "").toUpperCase(),
                    total_campo: metrica ? Number(metrica.total_campo) || 0 : 0,
                    appsn: metrica ? Number(metrica.appsn) || 0 : 0,
                    pendientes: metrica ? Number(metrica.pendientes) || 0 : 0,
                    sem_estadisticas: metrica ? Number(metrica.sem_estadisticas) || 0 : 0,
                    sem_derechohabientes: metrica ? Number(metrica.sem_derechohabientes) || 0 : 0,
                    sem_actualizacion: metrica ? Number(metrica.sem_actualizacion) || 0 : 0,
                    sem_total: metrica ? Number(metrica.sem_total) || 0 : 0,
                    dia_estadisticas: metrica ? Number(metrica.dia_estadisticas) || 0 : 0,
                    dia_derechohabientes: metrica ? Number(metrica.dia_derechohabientes) || 0 : 0,
                    dia_actualizacion: metrica ? Number(metrica.dia_actualizacion) || 0 : 0,
                    dia_total: metrica ? Number(metrica.dia_total) || 0 : 0,
                    desglose_dias: (metrica && Array.isArray(metrica.desglose_dias)) ? metrica.desglose_dias : [
                        { est: 0, der: 0, act: 0 },
                        { est: 0, der: 0, act: 0 },
                        { est: 0, der: 0, act: 0 },
                        { est: 0, der: 0, act: 0 },
                        { est: 0, der: 0, act: 0 },
                        { est: 0, der: 0, act: 0 }
                    ],
                    perfilCompleto: bPadron
                };
            });
        } else {
            listaEstadisticasGeneralesGlobal = (datos.brigadistas || []).map(b => ({
                nombre: (b.nombre || "").toUpperCase(),
                total_campo: Number(b.total_campo) || 0,
                appsn: Number(b.appsn) || 0,
                pendientes: Number(b.pendientes) || 0,
                sem_estadisticas: Number(b.sem_estadisticas) || 0,
                sem_derechohabientes: Number(b.sem_derechohabientes) || 0,
                sem_actualizacion: Number(b.sem_actualizacion) || 0,
                sem_total: Number(b.sem_total) || 0,
                dia_estadisticas: Number(b.dia_estadisticas) || 0,
                dia_derechohabientes: Number(b.dia_derechohabientes) || 0,
                dia_actualizacion: Number(b.dia_actualizacion) || 0,
                dia_total: Number(b.dia_total) || 0,
                desglose_dias: Array.isArray(b.desglose_dias) ? b.desglose_dias : [
                    { est: 0, der: 0, act: 0 },
                    { est: 0, der: 0, act: 0 },
                    { est: 0, der: 0, act: 0 },
                    { est: 0, der: 0, act: 0 },
                    { est: 0, der: 0, act: 0 },
                    { est: 0, der: 0, act: 0 }
                ],
                perfilCompleto: null
            }));
        }

        // 4. Limpiar buscadores y reiniciar ordenamientos de todas las tablas
        const inputBuscadorP6 = document.getElementById('p6_buscador');
        if (inputBuscadorP6) inputBuscadorP6.value = "";

        const inputBuscadorSem = document.getElementById('p6_buscadorSemanal');
        if (inputBuscadorSem) inputBuscadorSem.value = "";

        const inputBuscadorDia = document.getElementById('p6_buscadorDia');
        if (inputBuscadorDia) inputBuscadorDia.value = "";

        const inputBuscadorDesglose = document.getElementById('p6_buscadorDesglose');
        if (inputBuscadorDesglose) inputBuscadorDesglose.value = "";

        ordenActualP6 = { columna: 'pendientes', direccion: 'desc' };
        ordenSemanalP6 = { columna: 'sem_total', direccion: 'desc' };
        ordenDiaP6 = { columna: 'dia_total', direccion: 'desc' };

        actualizarIconosOrdenP6();
        actualizarIconosOrdenSemanalP6();
        actualizarIconosOrdenDiaP6();

        aplicarFiltroYOrdenP6();
        aplicarFiltroYOrdenSemanalP6();
        aplicarFiltroYOrdenDiaP6();
        aplicarFiltroDesgloseSemanalP6();

        ocultarCarga();
        irAPantalla(6);

    } catch (error) {
        console.error("Error en Pantalla 6:", error);
        ocultarCarga();
        alert("⚠️ No se pudieron cargar las estadísticas generales. Verifica la implementación del Apps Script.");
    }
}




function renderizarTablaMunicipiosP6(filasMunicipios) {
    const thead = document.getElementById('p6_theadMunicipios');
    const tbody = document.getElementById('p6_tbodyMunicipios');
    if (!thead || !tbody) return;

    thead.innerHTML = "";
    tbody.innerHTML = "";

    if (!filasMunicipios || filasMunicipios.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="padding: 0.75rem; color: var(--color-texto-mutado);">Sin datos municipales en columnas D:I de AppSN.</td></tr>`;
        return;
    }

    const encabezados = filasMunicipios[0];
    if (!Array.isArray(encabezados)) return;

    // 1. Detectar columnas visibles (excluyendo "Clave municipio" y "Meta SN") e índice de "Porcentaje visitas"
    const indicesVisibles = [];
    let idxPorcentaje = -1;

    encabezados.forEach((col, idx) => {
        const nombreCol = normalizarCadenaP6(col);
        const esClaveMun = nombreCol.includes("CLAVE") && nombreCol.includes("MUNICIPIO");
        const esMetaSN = nombreCol.includes("META") && nombreCol.includes("SN");

        if (nombreCol.includes("PORCENTAJE") && nombreCol.includes("VISITA")) {
            idxPorcentaje = idx;
        }

        if (!esClaveMun && !esMetaSN) {
            indicesVisibles.push(idx);
        }
    });

    // 2. Renderizar encabezado con el mismo diseño original
    const trHead = document.createElement('tr');
    indicesVisibles.forEach((origIdx, visiblePos) => {
        const th = document.createElement('th');
        th.innerText = encabezados[origIdx] || `Col ${origIdx + 1}`;
        th.style.cssText = `padding: 0.45rem 0.35rem; text-align: ${visiblePos === 0 ? 'left' : 'center'}; white-space: nowrap;`;
        trHead.appendChild(th);
    });
    thead.appendChild(trHead);

    // 3. Separar filas normales y fila de TOTAL (para dejar TOTAL siempre al final)
    const filasDatos = [];
    const filasTotales = [];

    for (let i = 1; i < filasMunicipios.length; i++) {
        const fila = filasMunicipios[i];
        if (!Array.isArray(fila)) continue;

        const esFilaTotal = fila.some(celda => normalizarCadenaP6(celda).includes("TOTAL"));
        if (esFilaTotal) {
            filasTotales.push(fila);
        } else {
            filasDatos.push(fila);
        }
    }

    // 4. Ordenar de menor a mayor (ascendente) por "Porcentaje visitas"
    if (idxPorcentaje !== -1) {
        filasDatos.sort((a, b) => {
            const valA = parseFloat(String(a[idxPorcentaje] || "0").replace(/[^0-9.-]/g, "")) || 0;
            const valB = parseFloat(String(b[idxPorcentaje] || "0").replace(/[^0-9.-]/g, "")) || 0;
            return valA - valB; // Ascendente (menor a mayor)
        });
    }

    // 5. Renderizar filas ordenadas y al final la fila de TOTAL
    const filasFinales = [...filasDatos, ...filasTotales];

    filasFinales.forEach((fila, i) => {
        const esFilaTotal = fila.some(celda => normalizarCadenaP6(celda).includes("TOTAL"));
        const tr = document.createElement('tr');
        tr.style.cssText = esFilaTotal
            ? "background-color: #fdf2f8; font-weight: 800; color: var(--color-guinda); border-top: 2px solid var(--color-guinda);"
            : `background-color: ${i % 2 === 0 ? '#f9fafb' : '#ffffff'}; border-bottom: 1px solid #e5e7eb;`;

        indicesVisibles.forEach((origIdx, visiblePos) => {
            const td = document.createElement('td');
            td.innerText = fila[origIdx] !== undefined ? fila[origIdx] : "";
            td.style.cssText = `padding: 0.45rem 0.35rem; text-align: ${visiblePos === 0 ? 'left' : 'center'}; font-weight: ${visiblePos === 0 || esFilaTotal ? '700' : '500'};`;
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });
}


// ========================================================================
// BLOQUE 3 (PANTALLA 6): TABLA INDIVIDUAL, FILTRO, ORDENAMIENTO Y PERFIL
// ========================================================================

function aplicarFiltroYOrdenP6() {
    const termino = normalizarCadenaP6(document.getElementById('p6_buscador')?.value || "");

    let filtrados = listaEstadisticasGeneralesGlobal.filter(item =>
        normalizarCadenaP6(item.nombre).includes(termino)
    );

    const { columna, direccion } = ordenActualP6;
    const factor = direccion === 'asc' ? 1 : -1;

    filtrados.sort((a, b) => {
        if (columna === 'nombre') {
            return a.nombre.localeCompare(b.nombre) * factor;
        }
        return (a[columna] - b[columna]) * factor;
    });

    renderizarTablaBrigadistasP6(filtrados);
}

function renderizarTablaBrigadistasP6(lista) {
    const tbody = document.getElementById('p6_tbodyBrigadistas');
    const contador = document.getElementById('p6_contadorBrigadistas');
    if (!tbody) return;

    tbody.innerHTML = "";
    if (contador) contador.innerText = lista.length;

    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="padding: 1rem; text-align: center; color: var(--color-texto-mutado);">No se encontraron coincidencias.</td></tr>`;
        return;
    }

    lista.forEach((item, index) => {
        const tr = document.createElement('tr');
        tr.style.cssText = `background-color: ${index % 2 === 0 ? '#ffffff' : '#f9fafb'}; border-bottom: 1px solid #e5e7eb; cursor: pointer; transition: background-color 0.15s;`;

        tr.innerHTML = `
            <td style="padding: 0.5rem 0.4rem; text-align: left; font-weight: 700; color: var(--color-guinda); text-decoration: underline;">
                ${item.nombre}
            </td>
            <td style="padding: 0.5rem 0.35rem; text-align: center; font-family: monospace; font-weight: 700; color: var(--color-texto-oscuro);">
                ${item.total_campo}
            </td>
            <td style="padding: 0.5rem 0.35rem; text-align: center; font-family: monospace; font-weight: 700; color: #059669;">
                ${item.appsn}
            </td>
            <td style="padding: 0.5rem 0.35rem; text-align: center; font-family: monospace; font-weight: 800; color: ${item.pendientes > 0 ? '#dc2626' : '#6b7280'};">
                ${item.pendientes}
            </td>
        `;

        tr.addEventListener('click', () => {
            pantallaOrigenSuperusuario = 6;
            const perfil = item.perfilCompleto || listaBrigadistasGlobal.find(
                b => normalizarCadenaP6(b.nombre) === normalizarCadenaP6(item.nombre)
            );

            if (perfil) {
                abrirPerfilDesdeSuperusuario(perfil);
            } else {
                abrirPerfilDesdeSuperusuario({
                    nombre: item.nombre,
                    municipio: "SIN MUNICIPIO",
                    zona: "SIN ZONA",
                    curp: "-",
                    telefono: "",
                    foto_url: "",
                    url_mapa_zona: ""
                });
            }
        });

        tbody.appendChild(tr);
    });
}

// Evento de búsqueda en tiempo real en Pantalla 6
document.getElementById('p6_buscador')?.addEventListener('input', aplicarFiltroYOrdenP6);

// Eventos de ordenamiento en los encabezados de la tabla de Pantalla 6
document.querySelectorAll('.p6-th-sort').forEach(th => {
    th.addEventListener('click', () => {
        const col = th.getAttribute('data-col');
        if (ordenActualP6.columna === col) {
            ordenActualP6.direccion = ordenActualP6.direccion === 'asc' ? 'desc' : 'asc';
        } else {
            ordenActualP6.columna = col;
            ordenActualP6.direccion = col === 'nombre' ? 'asc' : 'desc';
        }
        actualizarIconosOrdenP6();
        aplicarFiltroYOrdenP6();
    });
});

function actualizarIconosOrdenP6() {
    document.querySelectorAll('.p6-th-sort').forEach(th => {
        const col = th.getAttribute('data-col');
        const span = th.querySelector('.sort-icon');
        if (!span) return;
        if (col === ordenActualP6.columna) {
            span.innerText = ordenActualP6.direccion === 'asc' ? '▲' : '▼';
        } else {
            span.innerText = '↕';
        }
    });
}

// ========================================================================
// BLOQUE EXTRA: EXPORTACIÓN DE REGISTROS DETALLADOS EN CSV (PANTALLA 3)
// ========================================================================

document.getElementById('btnDescargarCSV')?.addEventListener('click', descargarRegistrosCSV);

function convertirMatrizACSV(filas) {
    return filas.map(fila => 
        fila.map(celda => {
            const texto = celda !== null && celda !== undefined ? String(celda) : "";
            // Escapar comillas dobles y envolver entre comillas si hay comas, saltos de línea o comillas
            if (texto.includes('"') || texto.includes(',') || texto.includes('\n') || texto.includes('\r')) {
                return `"${texto.replace(/"/g, '""')}"`;
            }
            return texto;
        }).join(',')
    ).join('\r\n');
}

function dispararDescargaArchivoCSV(contenidoCSV, nombreArchivo) {
    // \uFEFF agrega el BOM de UTF-8 para que Excel abra acentos y ñ correctamente
    const blob = new Blob(["\uFEFF" + contenidoCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = nombreArchivo;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

async function descargarRegistrosCSV() {
    const nombreFijoGafete = document.getElementById('credCompleto')?.innerText.trim() || "";
    const curpFijaGafete = document.getElementById('credIdentificacion')?.innerText.trim() || "BRIGADISTA";

    if (!nombreFijoGafete || nombreFijoGafete === "-" || nombreFijoGafete.length < 4) {
        alert("⚠️ No se pudo identificar el nombre del brigadista en pantalla.");
        return;
    }

    mostrarCarga("Extrayendo registros...");

    const urlExportar = `${SCRIPT_ESTADISTICAS_PROPIO}?action=exportar&nombre=${encodeURIComponent(nombreFijoGafete)}`;

    try {
        const respuesta = await fetch(urlExportar);
        if (!respuesta.ok) throw new Error("Error de conexión con el servidor de estadísticas.");

        const resultado = await respuesta.json();

        if (resultado.status !== "success" || !resultado.datos) {
            ocultarCarga();
            alert("⚠️ No se pudieron recuperar los datos para exportar.");
            return;
        }

        const hojas = [
            { clave: "Estadisticas", etiqueta: "Etapa2_Estadisticas" },
            { clave: "Derechohabientes", etiqueta: "Derechohabientes_SS" },
            { clave: "Actualizacion_Datos", etiqueta: "Actualizacion_Datos" }
        ];

        let archivosDescargados = 0;

        hojas.forEach((hoja, index) => {
            const filas = resultado.datos[hoja.clave];
            // Solo descargar si hay más de 1 fila (Fila 0 es encabezado + al menos 1 registro del brigadista)
            if (filas && filas.length > 1) {
                const csvTexto = convertirMatrizACSV(filas);
                const nombreArchivo = `${hoja.etiqueta}_${curpFijaGafete}.csv`;
                
                // Pequeño retardo escalonado para que navegadores móviles no bloqueen descargas múltiples
                setTimeout(() => {
                    dispararDescargaArchivoCSV(csvTexto, nombreArchivo);
                }, index * 400);

                archivosDescargados++;
            }
        });

        ocultarCarga();

        if (archivosDescargados === 0) {
            alert("ℹ️ Este brigadista aún no cuenta con registros capturados");
        } else {
            alert(`✅ Se están descargando ${archivosDescargados} archivo(s) .CSV con el desglose completo.`);
        }

    } catch (error) {
        console.error("Error exportando CSV:", error);
        ocultarCarga();
        alert("❌ Ocurrió un error al descargar los registros. Verifica tu conexión e intenta de nuevo.");
    }
}
// ========================================================================
// BLOQUE 4 (PANTALLA 6): TABLA DE VISITAS SEMANALES (LUNES A SÁBADO)
// ========================================================================

let ordenSemanalP6 = { columna: 'sem_total', direccion: 'desc' };

function aplicarFiltroYOrdenSemanalP6() {
    const termino = normalizarCadenaP6(document.getElementById('p6_buscadorSemanal')?.value || "");

    let filtrados = listaEstadisticasGeneralesGlobal.filter(item =>
        normalizarCadenaP6(item.nombre).includes(termino)
    );

    const { columna, direccion } = ordenSemanalP6;
    const factor = direccion === 'asc' ? 1 : -1;

    filtrados.sort((a, b) => {
        if (columna === 'nombre') {
            return a.nombre.localeCompare(b.nombre) * factor;
        }
        return ((a[columna] || 0) - (b[columna] || 0)) * factor;
    });

    renderizarTablaSemanalP6(filtrados);
}

function renderizarTablaSemanalP6(lista) {
    const tbody = document.getElementById('p6_tbodySemanal');
    if (!tbody) return;

    tbody.innerHTML = "";

    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="padding: 1rem; text-align: center; color: var(--color-texto-mutado);">No se encontraron coincidencias.</td></tr>`;
        return;
    }

    lista.forEach((item, index) => {
        const tr = document.createElement('tr');
        tr.style.cssText = `background-color: ${index % 2 === 0 ? '#ffffff' : '#f9fafb'}; border-bottom: 1px solid #e5e7eb; cursor: pointer; transition: background-color 0.15s;`;

        tr.innerHTML = `
            <td style="padding: 0.5rem 0.4rem; text-align: left; font-weight: 700; color: var(--color-guinda); text-decoration: underline;">
                ${item.nombre}
            </td>
            <td style="padding: 0.5rem 0.3rem; text-align: center; font-family: monospace; font-weight: 700; color: var(--color-texto-oscuro);">
                ${item.sem_estadisticas}
            </td>
            <td style="padding: 0.5rem 0.3rem; text-align: center; font-family: monospace; font-weight: 700; color: var(--color-texto-oscuro);">
                ${item.sem_derechohabientes}
            </td>
            <td style="padding: 0.5rem 0.3rem; text-align: center; font-family: monospace; font-weight: 700; color: var(--color-texto-oscuro);">
                ${item.sem_actualizacion}
            </td>
            <td style="padding: 0.5rem 0.3rem; text-align: center; font-family: monospace; font-weight: 800; color: ${item.sem_total > 0 ? '#059669' : '#6b7280'};">
                ${item.sem_total}
            </td>
        `;

        tr.addEventListener('click', () => {
            pantallaOrigenSuperusuario = 6;
            const perfil = item.perfilCompleto || listaBrigadistasGlobal.find(
                b => normalizarCadenaP6(b.nombre) === normalizarCadenaP6(item.nombre)
            );

            if (perfil) {
                abrirPerfilDesdeSuperusuario(perfil);
            } else {
                abrirPerfilDesdeSuperusuario({
                    nombre: item.nombre,
                    municipio: "SIN MUNICIPIO",
                    zona: "SIN ZONA",
                    curp: "-",
                    telefono: "",
                    foto_url: "",
                    url_mapa_zona: ""
                });
            }
        });

        tbody.appendChild(tr);
    });
}

document.getElementById('p6_buscadorSemanal')?.addEventListener('input', aplicarFiltroYOrdenSemanalP6);

document.querySelectorAll('.p6-th-sem-sort').forEach(th => {
    th.addEventListener('click', () => {
        const col = th.getAttribute('data-col-sem');
        if (ordenSemanalP6.columna === col) {
            ordenSemanalP6.direccion = ordenSemanalP6.direccion === 'asc' ? 'desc' : 'asc';
        } else {
            ordenSemanalP6.columna = col;
            ordenSemanalP6.direccion = col === 'nombre' ? 'asc' : 'desc';
        }
        actualizarIconosOrdenSemanalP6();
        aplicarFiltroYOrdenSemanalP6();
    });
});

function actualizarIconosOrdenSemanalP6() {
    document.querySelectorAll('.p6-th-sem-sort').forEach(th => {
        const col = th.getAttribute('data-col-sem');
        const span = th.querySelector('.sort-icon-sem');
        if (!span) return;
        if (col === ordenSemanalP6.columna) {
            span.innerText = ordenSemanalP6.direccion === 'asc' ? '▲' : '▼';
        } else {
            span.innerText = '↕';
        }
    });
}
// ========================================================================
// BLOQUE 5 (PANTALLA 6): TABLA DE VISITAS DEL DÍA
// ========================================================================

let ordenDiaP6 = { columna: 'dia_total', direccion: 'desc' };

function aplicarFiltroYOrdenDiaP6() {
    const termino = normalizarCadenaP6(document.getElementById('p6_buscadorDia')?.value || "");

    let filtrados = listaEstadisticasGeneralesGlobal.filter(item =>
        normalizarCadenaP6(item.nombre).includes(termino)
    );

    const { columna, direccion } = ordenDiaP6;
    const factor = direccion === 'asc' ? 1 : -1;

    filtrados.sort((a, b) => {
        if (columna === 'nombre') {
            return a.nombre.localeCompare(b.nombre) * factor;
        }
        return ((a[columna] || 0) - (b[columna] || 0)) * factor;
    });

    renderizarTablaDiaP6(filtrados);
}

function renderizarTablaDiaP6(lista) {
    const tbody = document.getElementById('p6_tbodyDia');
    if (!tbody) return;

    tbody.innerHTML = "";

    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="padding: 1rem; text-align: center; color: var(--color-texto-mutado);">No se encontraron coincidencias.</td></tr>`;
        return;
    }

    lista.forEach((item, index) => {
        const tr = document.createElement('tr');
        tr.style.cssText = `background-color: ${index % 2 === 0 ? '#ffffff' : '#f9fafb'}; border-bottom: 1px solid #e5e7eb; cursor: pointer; transition: background-color 0.15s;`;

        tr.innerHTML = `
            <td style="padding: 0.5rem 0.4rem; text-align: left; font-weight: 700; color: var(--color-guinda); text-decoration: underline;">
                ${item.nombre}
            </td>
            <td style="padding: 0.5rem 0.3rem; text-align: center; font-family: monospace; font-weight: 700; color: var(--color-texto-oscuro);">
                ${item.dia_estadisticas}
            </td>
            <td style="padding: 0.5rem 0.3rem; text-align: center; font-family: monospace; font-weight: 700; color: var(--color-texto-oscuro);">
                ${item.dia_derechohabientes}
            </td>
            <td style="padding: 0.5rem 0.3rem; text-align: center; font-family: monospace; font-weight: 700; color: var(--color-texto-oscuro);">
                ${item.dia_actualizacion}
            </td>
            <td style="padding: 0.5rem 0.3rem; text-align: center; font-family: monospace; font-weight: 800; color: ${item.dia_total > 0 ? '#059669' : '#6b7280'};">
                ${item.dia_total}
            </td>
        `;

        tr.addEventListener('click', () => {
            pantallaOrigenSuperusuario = 6;
            const perfil = item.perfilCompleto || listaBrigadistasGlobal.find(
                b => normalizarCadenaP6(b.nombre) === normalizarCadenaP6(item.nombre)
            );

            if (perfil) {
                abrirPerfilDesdeSuperusuario(perfil);
            } else {
                abrirPerfilDesdeSuperusuario({
                    nombre: item.nombre,
                    municipio: "SIN MUNICIPIO",
                    zona: "SIN ZONA",
                    curp: "-",
                    telefono: "",
                    foto_url: "",
                    url_mapa_zona: ""
                });
            }
        });

        tbody.appendChild(tr);
    });
}

document.getElementById('p6_buscadorDia')?.addEventListener('input', aplicarFiltroYOrdenDiaP6);

document.querySelectorAll('.p6-th-dia-sort').forEach(th => {
    th.addEventListener('click', () => {
        const col = th.getAttribute('data-col-dia');
        if (ordenDiaP6.columna === col) {
            ordenDiaP6.direccion = ordenDiaP6.direccion === 'asc' ? 'desc' : 'asc';
        } else {
            ordenDiaP6.columna = col;
            ordenDiaP6.direccion = col === 'nombre' ? 'asc' : 'desc';
        }
        actualizarIconosOrdenDiaP6();
        aplicarFiltroYOrdenDiaP6();
    });
});

function actualizarIconosOrdenDiaP6() {
    document.querySelectorAll('.p6-th-dia-sort').forEach(th => {
        const col = th.getAttribute('data-col-dia');
        const span = th.querySelector('.sort-icon-dia');
        if (!span) return;
        if (col === ordenDiaP6.columna) {
            span.innerText = ordenDiaP6.direccion === 'asc' ? '▲' : '▼';
        } else {
            span.innerText = '↕';
        }
    });
}
// ========================================================================
// BLOQUE 6 (PANTALLA 6): DESCARGA DE TABLAS CON FORMATO VISUAL (EXCEL)
// ========================================================================

function limpiarEstilosCSSParaExcel(elemento) {
    if (!elemento || !elemento.getAttribute) return;
    let estilo = elemento.getAttribute("style") || "";
    if (estilo) {
        estilo = estilo
            .replace(/var\(--color-guinda\)/g, "#611232")
            .replace(/var\(--color-dorado\)/g, "#d4af37")
            .replace(/var\(--color-texto-oscuro\)/g, "#111827")
            .replace(/var\(--color-texto-mutado\)/g, "#4b5563");
        elemento.setAttribute("style", estilo);
    }
}

function exportarTablaConFormatoP6(tablaElemento, tituloReporte, nombreArchivoBase) {
    if (!tablaElemento) {
        alert("⚠️ No se encontró la tabla para descargar.");
        return;
    }

    const filasDOM = tablaElemento.querySelectorAll("tbody tr");
    if (filasDOM.length === 0 || (filasDOM.length === 1 && filasDOM[0].querySelectorAll("td").length <= 1)) {
        alert("ℹ️ La tabla no contiene registros para exportar.");
        return;
    }

    const clonTabla = tablaElemento.cloneNode(true);
    clonTabla.removeAttribute("id");
    clonTabla.style.width = "100%";
    clonTabla.style.borderCollapse = "collapse";
    clonTabla.style.fontFamily = "Arial, sans-serif";
    clonTabla.style.fontSize = "10pt";

    // Mover filas de <tfoot> al final de <tbody> para que Excel respete posición y colores
    const tfoot = clonTabla.querySelector("tfoot");
    const tbody = clonTabla.querySelector("tbody");
    if (tfoot && tbody) {
        limpiarEstilosCSSParaExcel(tfoot);
        const bgTfoot = tfoot.style.backgroundColor || "#fdf2f8";
        const colorTfoot = tfoot.style.color || "#611232";
        tfoot.querySelectorAll("tr").forEach(tr => {
            limpiarEstilosCSSParaExcel(tr);
            tr.querySelectorAll("td").forEach(td => {
                limpiarEstilosCSSParaExcel(td);
                if (!td.style.backgroundColor) td.style.backgroundColor = bgTfoot;
                if (!td.style.color) td.style.color = colorTfoot;
                td.style.fontWeight = "bold";
            });
            tbody.appendChild(tr);
        });
        tfoot.remove();
    }

    // Estilizar encabezados
    clonTabla.querySelectorAll("thead, tr, th").forEach(el => limpiarEstilosCSSParaExcel(el));
    clonTabla.querySelectorAll("th").forEach(th => {
        th.innerHTML = th.innerHTML.replace(/[↕▲▼]/g, "").trim();
        if (!th.style.backgroundColor) th.style.backgroundColor = "#611232";
        th.style.color = "#ffffff";
        th.style.fontWeight = "bold";
        th.style.border = "1px solid #cccccc";
        th.style.padding = "6px 8px";
    });

    // Estilizar celdas de datos
    clonTabla.querySelectorAll("td").forEach(td => {
        limpiarEstilosCSSParaExcel(td);
        td.style.border = "1px solid #d1d5db";
        td.style.padding = "5px 8px";
        td.style.maxWidth = "none";
        td.style.width = "auto";
        td.style.whiteSpace = "nowrap";
    });

    // Expandir nombres completos (quitar recorte de 2 líneas)
    clonTabla.querySelectorAll("td div").forEach(div => {
        limpiarEstilosCSSParaExcel(div);
        div.style.display = "block";
        div.style.overflow = "visible";
        div.style.whiteSpace = "nowrap";
        div.style.fontSize = "10pt";
        div.style.textDecoration = "none";
    });

    const hoyTexto = new Date().toLocaleDateString("es-MX");
    const htmlExcel = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office"
              xmlns:x="urn:schemas-microsoft-com:office:excel"
              xmlns="http://w3.org">
        <head>
            <meta charset="UTF-8">
            <!--[if gte mso 9]>
            <xml>
                <x:ExcelWorkbook>
                    <x:ExcelWorksheets>
                        <x:ExcelWorksheet>
                            <x:Name>Reporte R02</x:Name>
                            <x:WorksheetOptions>
                                <x:DisplayGridlines/>
                            </x:WorksheetOptions>
                        </x:ExcelWorksheet>
                    </x:ExcelWorksheets>
                </x:ExcelWorkbook>
            </xml>
            <![endif]-->
        </head>
        <body>
            <table style="border-collapse: collapse; font-family: Arial, sans-serif; margin-bottom: 10px;">
                <tr>
                    <td colspan="8" style="font-size: 13pt; font-weight: bold; color: #611232; border: none;">
                        SERVIDORES DE LA NACIÓN R-02 — ${tituloReporte.toUpperCase()}
                    </td>
                </tr>
                <tr>
                    <td colspan="8" style="font-size: 10pt; color: #4b5563; border: none;">
                        Fecha de emisión: ${hoyTexto}
                    </td>
                </tr>
            </table>
            ${clonTabla.outerHTML}
        </body>
        </html>
    `;

    const blob = new Blob(["\uFEFF" + htmlExcel], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const hoyISO = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `${nombreArchivoBase}_${hoyISO}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// Reemplazar nodos de botones para limpiar cualquier evento CSV previo
function asignarEventoDescargaP6(idBoton, callback) {
    const btn = document.getElementById(idBoton);
    if (!btn) return;
    const clonBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(clonBtn, btn);
    clonBtn.addEventListener('click', callback);
}

asignarEventoDescargaP6('btnP6DescMunicipios', () => {
    exportarTablaConFormatoP6(
        document.getElementById('p6_tablaMunicipios'),
        'Captura en AppSN por Municipio',
        'Captura_AppSN_Municipios'
    );
});

asignarEventoDescargaP6('btnP6DescServidores', () => {
    exportarTablaConFormatoP6(
        document.getElementById('p6_tbodyBrigadistas')?.closest('table'),
        'Visitas por Servidor',
        'Visitas_Por_Servidor'
    );
});

asignarEventoDescargaP6('btnP6DescSemanal', () => {
    exportarTablaConFormatoP6(
        document.getElementById('p6_tbodySemanal')?.closest('table'),
        'Visitas de la Semana (Lun - Sáb)',
        'Visitas_Semana'
    );
});

asignarEventoDescargaP6('btnP6DescDia', () => {
    exportarTablaConFormatoP6(
        document.getElementById('p6_tbodyDia')?.closest('table'),
        'Visitas del Día',
        'Visitas_Del_Dia'
    );
});

asignarEventoDescargaP6('btnP6DescDesglose', () => {
    exportarTablaConFormatoP6(
        document.getElementById('p6_tablaDesgloseSemanal'),
        'Detalle Diario Semanal por Hoja (Solo Activos)',
        'Detalle_Diario_Semanal_Activos'
    );
});


// ========================================================================
// BLOQUE 7 (PANTALLA 6): TABLA DETALLE DIARIO SEMANAL (SOLO ACTIVOS)
// ========================================================================

let listaDesgloseActivosActual = [];

function aplicarFiltroDesgloseSemanalP6() {
    const termino = normalizarCadenaP6(document.getElementById('p6_buscadorDesglose')?.value || "");

    // Filtrar ÚNICAMENTE quienes tienen sem_total > 0 y coinciden con la búsqueda
    listaDesgloseActivosActual = listaEstadisticasGeneralesGlobal
        .filter(item => (item.sem_total || 0) > 0 && normalizarCadenaP6(item.nombre).includes(termino))
        .sort((a, b) => (b.sem_total || 0) - (a.sem_total || 0));

    renderizarTablaDesgloseSemanalP6(listaDesgloseActivosActual);
}

function renderizarCeldaValorSubcol(valor, esInicioDia) {
    const num = Number(valor) || 0;
    const bordeIzq = esInicioDia ? "border-left: 2px solid #cbd5e1;" : "border-left: 1px solid #f1f5f9;";
    const estiloTexto = num > 0
        ? "font-weight: 800; color: #111827;"
        : "font-weight: 500; color: #cbd5e1;";

    return `<td style="padding: 0.45rem 0.25rem; text-align: center; font-family: monospace; font-size: 0.76rem; ${bordeIzq} ${estiloTexto}">${num}</td>`;
}

function renderizarTablaDesgloseSemanalP6(lista) {
    const tbody = document.getElementById('p6_tbodyDesglose');
    const tfoot = document.getElementById('p6_tfootDesglose');
    const contador = document.getElementById('p6_contadorDesglose');
    if (!tbody || !tfoot) return;

    tbody.innerHTML = "";
    tfoot.innerHTML = "";
    if (contador) contador.innerText = lista.length;

    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="20" style="padding: 1rem; text-align: center; color: var(--color-texto-mutado);">Ningún brigadista ha reportado visitas en esta semana.</td></tr>`;
        return;
    }

    // Acumuladores globales por día (Lun=0 ... Sáb=5)
    const sumasDiarias = [
        { est: 0, der: 0, act: 0 },
        { est: 0, der: 0, act: 0 },
        { est: 0, der: 0, act: 0 },
        { est: 0, der: 0, act: 0 },
        { est: 0, der: 0, act: 0 },
        { est: 0, der: 0, act: 0 }
    ];
    let granTotalSemana = 0;

    lista.forEach((item, index) => {
        const bgFila = index % 2 === 0 ? '#ffffff' : '#f9fafb';
        const tr = document.createElement('tr');
        tr.style.cssText = `background-color: ${bgFila}; border-bottom: 1px solid #e5e7eb; cursor: pointer;`;

        const dias = item.desglose_dias || [];
        let celdasDiasHTML = "";

        for (let d = 0; d < 6; d++) {
            const infoDia = dias[d] || { est: 0, der: 0, act: 0 };
            const est = Number(infoDia.est) || 0;
            const der = Number(infoDia.der) || 0;
            const act = Number(infoDia.act) || 0;

            sumasDiarias[d].est += est;
            sumasDiarias[d].der += der;
            sumasDiarias[d].act += act;

            celdasDiasHTML += renderizarCeldaValorSubcol(est, true);
            celdasDiasHTML += renderizarCeldaValorSubcol(der, false);
            celdasDiasHTML += renderizarCeldaValorSubcol(act, false);
        }

        const totalBrig = Number(item.sem_total) || 0;
        granTotalSemana += totalBrig;

                tr.innerHTML = `
            <td title="${item.nombre}" style="padding: 0.35rem 0.3rem; text-align: left; font-weight: 700; color: var(--color-guinda); position: sticky; left: 0; background-color: ${bgFila}; z-index: 1; width: 110px; min-width: 110px; max-width: 110px; border-right: 2px solid #cbd5e1;">
                <div style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-overflow: ellipsis; white-space: normal; line-height: 1.15; font-size: 0.62rem; text-decoration: underline;">
                    ${item.nombre}
                </div>
            </td>
            ${celdasDiasHTML}
            <td style="padding: 0.4rem 0.3rem; text-align: center; font-family: monospace; font-size: 0.8rem; font-weight: 800; color: #059669; background-color: #ecfdf5; border-left: 2px solid #a7f3d0;">
                ${totalBrig}
            </td>
        `;


        tr.addEventListener('click', () => {
            pantallaOrigenSuperusuario = 6;
            const perfil = item.perfilCompleto || listaBrigadistasGlobal.find(
                b => normalizarCadenaP6(b.nombre) === normalizarCadenaP6(item.nombre)
            );
            abrirPerfilDesdeSuperusuario(perfil || {
                nombre: item.nombre,
                municipio: "SIN MUNICIPIO",
                zona: "SIN ZONA",
                curp: "-",
                telefono: "",
                foto_url: "",
                url_mapa_zona: ""
            });
        });

        tbody.appendChild(tr);
    });

    // Renderizar Fila Inferior de Suma Diaria Global (desglosada y total por día)
    let footerSubcolsHTML = "";
    let footerTotalesDiaHTML = "";
    const nombresDias = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

    for (let d = 0; d < 6; d++) {
        const s = sumasDiarias[d];
        const totalDia = s.est + s.der + s.act;

        footerSubcolsHTML += `
            <td style="padding: 0.4rem 0.25rem; text-align: center; font-family: monospace; font-size: 0.76rem; border-left: 2px solid #f472b6;">${s.est}</td>
            <td style="padding: 0.4rem 0.25rem; text-align: center; font-family: monospace; font-size: 0.76rem; border-left: 1px solid #fbcfe8;">${s.der}</td>
            <td style="padding: 0.4rem 0.25rem; text-align: center; font-family: monospace; font-size: 0.76rem; border-left: 1px solid #fbcfe8;">${s.act}</td>
        `;

        footerTotalesDiaHTML += `
            <td colspan="3" style="padding: 0.35rem 0.25rem; text-align: center; font-size: 0.72rem; background-color: #fce7f3; border-left: 2px solid #f472b6; border-top: 1px solid #fbcfe8;">
                Total ${nombresDias[d]}: <strong>${totalDia}</strong>
            </td>
        `;
    }

       tfoot.innerHTML = `
        <tr>
            <td style="padding: 0.4rem 0.3rem; text-align: left; position: sticky; left: 0; background-color: #fdf2f8; z-index: 3; width: 110px; min-width: 110px; max-width: 110px; font-size: 0.62rem; border-right: 2px solid #f472b6;">
                SUMA HOJA
            </td>
            ${footerSubcolsHTML}
            <td rowspan="2" style="padding: 0.45rem 0.3rem; text-align: center; font-family: monospace; font-size: 0.88rem; font-weight: 900; background-color: #fce7f3; border-left: 2px solid #f472b6;">
                ${granTotalSemana}
            </td>
        </tr>
        <tr>
            <td style="padding: 0.35rem 0.3rem; text-align: left; position: sticky; left: 0; background-color: #fce7f3; z-index: 3; width: 110px; min-width: 110px; max-width: 110px; font-size: 0.62rem; border-right: 2px solid #f472b6; border-top: 1px solid #fbcfe8;">
                SUMA DÍA
            </td>
            ${footerTotalesDiaHTML}
        </tr>
    `;

}

document.getElementById('p6_buscadorDesglose')?.addEventListener('input', aplicarFiltroDesgloseSemanalP6);

