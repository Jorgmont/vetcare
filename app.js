document.addEventListener('DOMContentLoaded', () => {
    // ---- DATABASE MODULE ----
    const DB_KEY_CITAS = 'vetcare_citas';
    const DB_KEY_AJUSTES = 'vetcare_ajustes';
    const DB_KEY_RECORDATORIOS = 'vetcare_recordatorios';
    const DB_KEY_HISTORIAL = 'vetcare_historial';

    const db = {
        init() {
            if (!localStorage.getItem(DB_KEY_AJUSTES)) localStorage.setItem(DB_KEY_AJUSTES, JSON.stringify({ doctorName: 'Dr. Ezequiel', clinicName: 'VetCare' }));
            if (!localStorage.getItem(DB_KEY_CITAS)) localStorage.setItem(DB_KEY_CITAS, JSON.stringify([]));
            if (!localStorage.getItem(DB_KEY_RECORDATORIOS)) localStorage.setItem(DB_KEY_RECORDATORIOS, JSON.stringify([]));
            if (!localStorage.getItem(DB_KEY_HISTORIAL)) localStorage.setItem(DB_KEY_HISTORIAL, JSON.stringify([]));
        },
        getAjustes() { return JSON.parse(localStorage.getItem(DB_KEY_AJUSTES)); },
        saveAjustes(data) { localStorage.setItem(DB_KEY_AJUSTES, JSON.stringify(data)); },
        getCitas() { return JSON.parse(localStorage.getItem(DB_KEY_CITAS)); },
        saveCitas(citas) { localStorage.setItem(DB_KEY_CITAS, JSON.stringify(citas)); },
        getRecordatorios() { return JSON.parse(localStorage.getItem(DB_KEY_RECORDATORIOS)); },
        saveRecordatorios(recs) { localStorage.setItem(DB_KEY_RECORDATORIOS, JSON.stringify(recs)); },
        getHistorial() { return JSON.parse(localStorage.getItem(DB_KEY_HISTORIAL)); },
        saveHistorial(hist) { localStorage.setItem(DB_KEY_HISTORIAL, JSON.stringify(hist)); }
    };

    db.init();

    // ---- STATE REFRESHERS ----
    function refreshConfigUI() {
        const conf = db.getAjustes();
        document.getElementById('lblDoctorName').textContent = conf.doctorName;
        document.getElementById('lblClinicName').textContent = conf.clinicName;
        document.getElementById('docTitle').textContent = `${conf.clinicName} - Dashboard Clínico`;
        document.getElementById('configDoctorName').value = conf.doctorName;
        document.getElementById('configClinicName').value = conf.clinicName;
    }

    function renderCitas() {
        const citas = db.getCitas().reverse(); 
        const dashboardList = document.getElementById('dashboardAppointments');
        const tableBody = document.getElementById('citasTableBody');
        const statCount = document.getElementById('statTotalCitas');
        
        statCount.textContent = citas.length;
        dashboardList.innerHTML = '';
        tableBody.innerHTML = '';

        if (citas.length === 0) {
            dashboardList.innerHTML = '<p class="text-muted" style="text-align:center; padding: 20px;">No hay citas agendadas.</p>';
            tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Directorio limpio.</td></tr>';
        } else {
            citas.forEach((cita, index) => {
                let schStr = "Dato Antiguo";
                if(cita.scheduledDate) {
                    const [y, m, d] = cita.scheduledDate.split('-');
                    schStr = `${d}/${m}/${y} a las ${cita.scheduledTime}`;
                }

                // Render Dashboard - MINIMALIST
                if (index < 4) {
                    dashboardList.innerHTML += `
                        <div class="appointment-card fade-in" style="animation-delay: ${index * 0.1}s">
                            <div class="pet-info">
                                <div class="pet-avatar"><i class="fas fa-paw"></i></div>
                                <div>
                                    <h4>${cita.petName}</h4>
                                    <p>${cita.reason}</p>
                                </div>
                            </div>
                            <div style="text-align:right; display:flex; align-items:center; gap: 15px;" class="text-muted">
                                <span style="font-size:0.85rem;font-weight:600;"><i class="fas fa-clock"></i> ${cita.scheduledTime}</span>
                                <div class="appointment-actions">
                                    <button class="btn-icon aceptar-cita-btn" data-id="${cita.id}" title="Finalizar Atención y Programar Entrega"><i class="fas fa-check"></i></button>
                                    <button class="btn-icon danger delete-cita-btn" data-id="${cita.id}" title="Borrar y Cancelar Cita" style="width:35px;height:35px;font-size:0.8rem;margin-left:5px;"><i class="fas fa-times"></i></button>
                                </div>
                            </div>
                        </div>
                    `;
                }

                // Render Detailed Table
                tableBody.innerHTML += `
                    <tr>
                        <td>
                            <strong>${cita.ownerName || 'Desconocido'}</strong><br>
                            <span class="text-muted" style="font-size:0.85rem;"><i class="fas fa-phone"></i> ${cita.phone || 'N/A'}</span>
                        </td>
                        <td>
                            <strong>${cita.petName}</strong><br>
                            <span class="text-muted" style="font-size:0.85rem;">${cita.reason}</span>
                        </td>
                        <td><span style="font-weight:600; color:var(--primary);"><i class="fas fa-calendar-alt"></i> ${schStr}</span></td>
                        <td><span class="text-muted" style="font-size:0.85rem;">Ingresado:<br>${cita.createdAt}</span></td>
                        <td>
                            <button class="btn-icon aceptar-cita-btn" data-id="${cita.id}" title="Atención Completada" style="width:40px;height:40px;font-size:1rem; background: var(--bg-color);"><i class="fas fa-check"></i></button>
                        </td>
                    </tr>
                `;
            });
        }

        // Action: Aceptar Cita (Triggers Modal transfer)
        document.querySelectorAll('.aceptar-cita-btn').forEach(btn => btn.addEventListener('click', onAceptarCitaClick));
        // Action: Borrar Absoluto
        document.querySelectorAll('.delete-cita-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                db.saveCitas(db.getCitas().filter(c => c.id.toString() !== e.currentTarget.getAttribute('data-id')));
                refreshAll();
            });
        });
    }

    function renderRecordatorios() {
        const recs = db.getRecordatorios();
        const listContainer = document.getElementById('recordatoriosList');
        const statTotal = document.getElementById('statTotalEntregas');
        
        statTotal.textContent = recs.length;
        listContainer.innerHTML = '';

        if (recs.length === 0) listContainer.innerHTML = '<p class="text-muted">No hay entregas pendientes hoy.</p>';

        recs.forEach(rec => {
            listContainer.innerHTML += `
                <div class="reminder-card fade-in">
                    <div class="reminder-header">
                        <div>
                            <h4><i class="fas fa-dog" style="color:var(--text-muted); margin-right:5px;"></i> ${rec.petName}</h4>
                            <p><i class="fas fa-user"></i> Dueño: ${rec.ownerName}</p>
                            <p style="font-size: 0.8rem; margin-top:4px;">Motivo Original: ${rec.reason}</p>
                        </div>
                        <span class="reminder-badge"><i class="fas fa-clock"></i> Pasará a las: ${rec.time}</span>
                    </div>
                    <div class="reminder-actions">
                        <button class="btn-primary entregar-btn" data-id="${rec.id}" style="padding: 8px 16px; font-size: 0.9rem; background:#10b981; box-shadow:none;">
                            <i class="fas fa-check-double"></i> Marcar Entregada
                        </button>
                    </div>
                </div>
            `;
        });

        // ACTION: Entregar Mascota (Mueve al Historial)
        document.querySelectorAll('.entregar-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const targetId = e.currentTarget.getAttribute('data-id');
                const asRec = db.getRecordatorios().find(r => r.id.toString() === targetId);
                if(asRec) {
                    const hs = db.getHistorial();
                    hs.push({
                        ...asRec,
                        deliveredAt: new Date().toLocaleString()
                    });
                    db.saveHistorial(hs);
                    db.saveRecordatorios(db.getRecordatorios().filter(r => r.id.toString() !== targetId));
                    refreshAll();
                }
            });
        });
    }

    function renderHistorial() {
        const hist = db.getHistorial().reverse();
        const tableBody = document.getElementById('historialTableBody');
        const statGlobal = document.getElementById('histTotalGlobal');
        const statHoy = document.getElementById('histTotalHoy');
        
        statGlobal.textContent = hist.length;
        
        // Count today's deliveries
        const todayStr = new Date().toLocaleDateString();
        const countHoy = hist.filter(h => h.deliveredAt.includes(todayStr)).length;
        statHoy.textContent = countHoy;

        tableBody.innerHTML = '';
        if (hist.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="3" style="text-align:center;">El historial está vacío.</td></tr>';
        } else {
            hist.forEach(h => {
                tableBody.innerHTML += `
                    <tr>
                        <td>
                             <span style="font-weight:600; color:var(--text-main);"><i class="fas fa-check-double" style="color:#10b981;"></i> Salida Exitosa</span><br>
                             <span class="text-muted" style="font-size:0.85rem;">${h.deliveredAt}</span>
                        </td>
                        <td>
                            <strong>${h.ownerName}</strong><br>
                            <span class="text-muted" style="font-size:0.85rem;"><i class="fas fa-phone"></i> ${h.phone}</span>
                        </td>
                        <td>
                            <strong>${h.petName}</strong><br>
                            <span class="text-muted" style="font-size:0.85rem;">Motivo Atendido: ${h.reason}</span>
                        </td>
                    </tr>
                `;
            });
        }
    }

    // ---- CALENDAR MODULE ----
    let currentDate = new Date();
    function renderCalendar() {
        const grid = document.getElementById('calendarGrid');
        const monthYearTxt = document.getElementById('currentMonthYear');
        grid.innerHTML = '';
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth(); 
        const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
        monthYearTxt.textContent = `${months[month]} ${year}`;
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        for(let i = 0; i < firstDay; i++) grid.innerHTML += `<div class="calendar-day empty"></div>`;
        const citas = db.getCitas();
        const todayReal = new Date();
        for(let day = 1; day <= daysInMonth; day++) {
            let mm = String(month + 1).padStart(2, '0');
            let dd = String(day).padStart(2, '0');
            let targetDateStr = `${year}-${mm}-${dd}`;
            const dayCitas = citas.filter(c => c.scheduledDate === targetDateStr);
            let isToday = (day === todayReal.getDate() && month === todayReal.getMonth() && year === todayReal.getFullYear());
            let eventsHtml = dayCitas.map(c => `<div class="day-event">${c.scheduledTime} - ${c.petName}</div>`).join('');
            grid.innerHTML += `<div class="calendar-day ${isToday ? 'today' : ''}"><span class="day-number">${day}</span>${eventsHtml}</div>`;
        }
    }

    document.getElementById('btnPrevMonth').addEventListener('click', () => { currentDate.setMonth(currentDate.getMonth() - 1); renderCalendar(); });
    document.getElementById('btnNextMonth').addEventListener('click', () => { currentDate.setMonth(currentDate.getMonth() + 1); renderCalendar(); });

    // MASTER REFRESHER
    function refreshAll() {
        refreshConfigUI();
        renderCitas();
        renderRecordatorios();
        renderHistorial();
        renderCalendar();
    }
    refreshAll();

    // ---- ROUTING ----
    const navItems = document.querySelectorAll('.nav-menu .nav-item');
    const views = document.querySelectorAll('.view');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            if(item.classList.contains('logout')) return;
            e.preventDefault();
            const targetId = item.getAttribute('data-target');
            if(!targetId) return;

            navItems.forEach(n => n.classList.remove('active')); item.classList.add('active');
            views.forEach(v => v.classList.remove('active')); document.getElementById(targetId).classList.add('active');
            if(targetId === 'view-calendario') renderCalendar();
        });
    });

    // ---- WORKFLOW FORMS & MODALS ----
    
    // 1. Crear Cita
    const modalCita = document.getElementById("consultaModal");
    document.getElementById("btnNuevaConsulta").addEventListener("click", () => {
        let dt = new Date();
        document.getElementById("scheduledDate").value = dt.toISOString().split("T")[0];
        document.getElementById("scheduledTime").value = dt.toTimeString().substring(0,5);
        modalCita.classList.add("active");
    });
    document.getElementById("closeModal").addEventListener("click", () => modalCita.classList.remove("active"));
    document.getElementById("consultaForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const citas = db.getCitas();
        citas.push({ 
            id: Date.now(), 
            ownerName: document.getElementById("ownerName").value, 
            phone: document.getElementById("ownerPhone").value, 
            petName: document.getElementById("petName").value, 
            reason: document.getElementById("reason").value, 
            createdAt: new Date().toLocaleString(), 
            scheduledDate: document.getElementById("scheduledDate").value, 
            scheduledTime: document.getElementById("scheduledTime").value 
        });
        db.saveCitas(citas);
        document.getElementById("consultaForm").reset();
        modalCita.classList.remove("active");
        refreshAll();
    });

    // 2. Aceptar Cita (Mover a Recordatorio)
    const modalAceptarCita = document.getElementById("aceptarCitaModal");
    const formAceptarCita = document.getElementById("moverARecordatorioForm");
    
    function onAceptarCitaClick(e) {
        const id = e.currentTarget.getAttribute('data-id');
        const asCita = db.getCitas().find(c => c.id.toString() === id);
        if(asCita) {
            document.getElementById("aceptarCitaId").value = id;
            document.getElementById("lblAceptarMascota").textContent = asCita.petName;
            document.getElementById("lblAceptarOwner").textContent = asCita.ownerName || "el dueño";
            
            // Set default delivery time to Current Time + 1 hour as convenience
            let delivery = new Date();
            delivery.setHours(delivery.getHours() + 1);
            document.getElementById("horaRecogida").value = delivery.toTimeString().substring(0,5);

            modalAceptarCita.classList.add("active");
        }
    }
    
    document.getElementById("closeAceptarCita").addEventListener("click", () => modalAceptarCita.classList.remove("active"));
    formAceptarCita.addEventListener("submit", (e) => {
        e.preventDefault();
        const targetId = document.getElementById("aceptarCitaId").value;
        const timeVal = document.getElementById("horaRecogida").value;
        const citaOrig = db.getCitas().find(c => c.id.toString() === targetId);
        
        if (citaOrig) {
            const recs = db.getRecordatorios();
            recs.push({
                ...citaOrig,
                time: timeVal
            });
            db.saveRecordatorios(recs);
            db.saveCitas(db.getCitas().filter(c => c.id.toString() !== targetId));
            formAceptarCita.reset();
            modalAceptarCita.classList.remove("active");
            
            // Auto navigate to recordatorios to show the workflow action succeeded nicely
            document.querySelector('[data-target="view-recordatorios"]').click(); 
            // the click also triggers rendering, but we refresh all just in case
            refreshAll(); 
        }
    });

    // Modal global closure
    window.addEventListener("click", (e) => { 
        if(e.target === modalCita) modalCita.classList.remove("active"); 
        if(e.target === modalAceptarCita) modalAceptarCita.classList.remove("active"); 
    });

    // ---- AJUSTES Y BUSQUEDA ----
    document.getElementById("settingsForm").addEventListener("submit", (e) => {
        e.preventDefault();
        db.saveAjustes({ 
            doctorName: document.getElementById("configDoctorName").value, 
            clinicName: document.getElementById("configClinicName").value 
        });
        refreshConfigUI();
        const btn = document.getElementById("btnGuardarAjustes");
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-check"></i> Guardado';
        btn.style.background = '#10b981';
        setTimeout(() => { btn.innerHTML = originalText; btn.style.background = ''; }, 2000);
    });

    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    searchInput.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        if (term.trim() === '') { searchResults.classList.add('hidden'); return; }

        const matches = db.getCitas().filter(c => 
            c.petName.toLowerCase().includes(term) || 
            (c.ownerName && c.ownerName.toLowerCase().includes(term))
        );

        searchResults.innerHTML = '';
        if (matches.length > 0) {
            matches.forEach(m => {
                searchResults.innerHTML += `
                    <div class="search-item" onclick="document.querySelector('[data-target=\\'view-citas\\']').click()">
                        <h4>${m.petName} (Dueño: ${m.ownerName})</h4>
                        <p>Cita: ${m.scheduledDate} a las ${m.scheduledTime}</p>
                    </div>
                `;
            });
        } else {
            searchResults.innerHTML = `<div class="search-item"><p>No se encontraron expedientes activos.</p></div>`;
        }
        searchResults.classList.remove('hidden');
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.search-bar')) searchResults.classList.add('hidden'); });

    // Ripple effect
    document.querySelectorAll(".btn-primary").forEach(btn => {
        btn.addEventListener("click", function(e) {
            const rect = e.target.getBoundingClientRect();
            let ripple = document.createElement("span");
            ripple.style.position = 'absolute'; ripple.style.left = `${e.clientX - rect.left}px`; ripple.style.top = `${e.clientY - rect.top}px`;
            ripple.style.background = 'rgba(255,255,255,0.4)'; ripple.style.width = '100px'; ripple.style.height = '100px';
            ripple.style.borderRadius = '50%'; ripple.style.transform = 'translate(-50%, -50%) scale(0)';
            ripple.style.animation = 'ripple-effect 0.6s linear'; ripple.style.pointerEvents = 'none';
            this.style.position = 'relative'; this.style.overflow = 'hidden'; this.appendChild(ripple);
            setTimeout(() => ripple.remove(), 600);
        });
    });
});
