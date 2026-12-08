import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2, Clock, AlertTriangle, ArrowRightLeft, Lock, ShieldCheck,
  Users, Calendar, ClipboardList, BarChart3, History, LogOut, Play,
  CheckSquare, Plus, Search, Filter, Download, Eye, Edit, Trash2,
  Power, KeyRound, ChevronRight, AlertCircle, FileText, Building2,
  UserCheck, RefreshCw, X, Check, Info, Sparkles, ArrowUpRight, Layers
} from 'lucide-react';

// ============================================================================
// 1. ARQUITECTURA, MODELO DE DATOS INICIAL Y MOTOR DE REGLAS DE NEGOCIO
// ============================================================================

const INITIAL_TENANT = {
  id: 'hotel-benidorm-palace-01',
  name: 'Grand Hotel Mediterráneo ****',
  timezone: 'Europe/Madrid',
  currency: 'EUR'
};

const INITIAL_USERS = [
  {
    id: 'u-admin-1',
    tenantId: INITIAL_TENANT.id,
    name: 'Elena Rostova',
    email: 'direccion@hotelmediterraneo.es',
    role: 'ADMIN',
    active: true,
    avatar: 'ER',
    department: 'Dirección General',
    lastLogin: '2026-12-08 08:30'
  },
  {
    id: 'u-rec-1',
    tenantId: INITIAL_TENANT.id,
    name: 'Carlos Mendoza',
    email: 'cmendoza@hotelmediterraneo.es',
    role: 'RECEPTIONIST',
    active: true,
    avatar: 'CM',
    department: 'Recepción - Mañana',
    lastLogin: '2026-12-08 07:02'
  },
  {
    id: 'u-rec-2',
    tenantId: INITIAL_TENANT.id,
    name: 'Lucía Fernández',
    email: 'lfernandez@hotelmediterraneo.es',
    role: 'RECEPTIONIST',
    active: true,
    avatar: 'LF',
    department: 'Recepción - Tarde',
    lastLogin: '2026-12-07 14:58'
  },
  {
    id: 'u-rec-3',
    tenantId: INITIAL_TENANT.id,
    name: 'Javier Soler',
    email: 'jsoler@hotelmediterraneo.es',
    role: 'RECEPTIONIST',
    active: true,
    avatar: 'JS',
    department: 'Recepción - Noche',
    lastLogin: '2026-12-07 22:55'
  }
];

// Definición de Turnos (Incluyendo turno nocturno que cruza medianoche)
const INITIAL_SHIFTS = [
  {
    id: 'shift-morning',
    tenantId: INITIAL_TENANT.id,
    name: 'Turno Mañana',
    code: 'M',
    startTime: '07:00',
    endTime: '15:00',
    crossesMidnight: false,
    assignedUserIds: ['u-rec-1'],
    color: 'amber'
  },
  {
    id: 'shift-afternoon',
    tenantId: INITIAL_TENANT.id,
    name: 'Turno Tarde',
    code: 'T',
    startTime: '15:00',
    endTime: '23:00',
    crossesMidnight: false,
    assignedUserIds: ['u-rec-2'],
    color: 'blue'
  },
  {
    id: 'shift-night',
    tenantId: INITIAL_TENANT.id,
    name: 'Turno Noche (Auditoría)',
    code: 'N',
    startTime: '23:00',
    endTime: '07:00',
    crossesMidnight: true,
    assignedUserIds: ['u-rec-3'],
    color: 'indigo'
  }
];

// Definición de Tareas Maestras (Plantillas recurrentes)
const INITIAL_TASK_TEMPLATES = [
  {
    id: 'tpl-1',
    tenantId: INITIAL_TENANT.id,
    title: 'Revisión de llegadas VIP y asignación de habitaciones',
    description: 'Verificar reservas VIP del día, confirmar amenidades con Pisos y bloquear habitaciones silenciosas.',
    category: 'Reservas y VIP',
    frequency: 'DAILY', // DAILY, WEEKLY, BIWEEKLY, ANNUAL
    scheduleConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    shiftIds: ['shift-morning'],
    deadlineTime: '11:30',
    estimatedMinutes: 30,
    priority: 'HIGH', // LOW, MEDIUM, HIGH, URGENT
    assignedRole: 'RECEPTIONIST',
    instructions: 'Revisar notas de reserva en PMS. Confirmar tarjeta de bienvenida firmada por Dirección.',
    requiresAdminReview: false,
    active: true
  },
  {
    id: 'tpl-2',
    tenantId: INITIAL_TENANT.id,
    title: 'Arqueo de caja y cierre parcial de TPV',
    description: 'Contar efectivo en caja física, cuadrar cobros con tarjeta y registrar movimientos en el libro de caja.',
    category: 'Facturación y Caja',
    frequency: 'DAILY',
    scheduleConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    shiftIds: ['shift-morning', 'shift-afternoon', 'shift-night'],
    deadlineTime: '14:45',
    estimatedMinutes: 20,
    priority: 'URGENT',
    assignedRole: 'RECEPTIONIST',
    instructions: 'Cualquier descuadre superior a 2€ debe reportarse inmediatamente en observaciones.',
    requiresAdminReview: false,
    active: true
  },
  {
    id: 'tpl-3',
    tenantId: INITIAL_TENANT.id,
    title: 'Envío de fichero de viajeros (SES.HOSPEDAJES / Policía)',
    description: 'Generar y transmitir el parte de entrada de viajeros registrados en las últimas 24 horas.',
    category: 'Cumplimiento Legal',
    frequency: 'DAILY',
    scheduleConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    shiftIds: ['shift-night'],
    deadlineTime: '02:00',
    estimatedMinutes: 25,
    priority: 'URGENT',
    assignedRole: 'RECEPTIONIST',
    instructions: 'Comprobar que todos los documentos de identidad tienen número de soporte válido.',
    requiresAdminReview: false,
    active: true
  },
  {
    id: 'tpl-4',
    tenantId: INITIAL_TENANT.id,
    title: 'Auditoría nocturna y producción diaria del PMS',
    description: 'Ejecutar cierre del día hotelero, lanzar cargos de alojamiento y generar listado de desayunos.',
    category: 'Auditoría',
    frequency: 'DAILY',
    scheduleConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    shiftIds: ['shift-night'],
    deadlineTime: '04:30',
    estimatedMinutes: 45,
    priority: 'HIGH',
    assignedRole: 'RECEPTIONIST',
    instructions: 'Verificar primero que no quedan check-ins pendientes del día sin marcar No-Show.',
    requiresAdminReview: false,
    active: true
  },
  {
    id: 'tpl-5',
    tenantId: INITIAL_TENANT.id,
    title: 'Control semanal de facturas pendientes de cobro (Crédito Empresas)',
    description: 'Revisar saldos de agencias y empresas con crédito autorizado y enviar recordatorios de vencimiento.',
    category: 'Facturación y Caja',
    frequency: 'WEEKLY',
    scheduleConfig: { daysOfWeek: [2] }, // Martes (Hoy es Martes 8 Dic 2026)
    shiftIds: ['shift-afternoon'],
    deadlineTime: '20:00',
    estimatedMinutes: 40,
    priority: 'MEDIUM',
    assignedRole: 'RECEPTIONIST',
    instructions: 'Adjuntar albaranes firmados en el envío por correo electrónico.',
    requiresAdminReview: true,
    active: true
  },
  {
    id: 'tpl-6',
    tenantId: INITIAL_TENANT.id,
    title: 'Revisión quincenal de llaves maestras y tarjetas de emergencia',
    description: 'Auditar el inventario físico de llaves maestras de recepción y verificar caducidad de codificación.',
    category: 'Seguridad y Control',
    frequency: 'BIWEEKLY',
    scheduleConfig: { anchorDate: '2026-11-24' }, // Exactamente hace 14 días -> Toca hoy!
    shiftIds: ['shift-morning'],
    deadlineTime: '13:00',
    estimatedMinutes: 25,
    priority: 'HIGH',
    assignedRole: 'RECEPTIONIST',
    instructions: 'Firmar hoja de custodia en el armario de seguridad.',
    requiresAdminReview: true,
    active: true
  },
  {
    id: 'tpl-7',
    tenantId: INITIAL_TENANT.id,
    title: 'Verificación anual de contratos TTOO y tarifas rack',
    description: 'Comprobar carga de tarifas oficiales para el próximo ejercicio fiscal en el motor de reservas.',
    category: 'Administración',
    frequency: 'ANNUAL',
    scheduleConfig: { month: 12, day: 8 }, // 8 de Diciembre -> Toca hoy!
    shiftIds: ['shift-morning'],
    deadlineTime: '14:00',
    estimatedMinutes: 60,
    priority: 'MEDIUM',
    assignedRole: 'RECEPTIONIST',
    instructions: 'Validar impuestos incluidos (IVA 10%) y suplementos de temporada alta.',
    requiresAdminReview: true,
    active: true
  }
];

// Instancias de Tareas Operativas (Incluye tareas heredadas con trazabilidad para demostrar continuidad)
const INITIAL_TASK_INSTANCES = [
  {
    id: 'inst-inherited-101',
    templateId: 'tpl-3',
    tenantId: INITIAL_TENANT.id,
    title: 'Incidencia Check-in Hab. 402 - Pasaporte ilegible para Policía',
    description: 'El huésped de la 402 quedó en bajar esta mañana con el pasaporte original para escanearlo correctamente.',
    category: 'Cumplimiento Legal',
    frequency: 'DAILY',
    priority: 'URGENT',
    deadlineTime: '10:30',
    requiresAdminReview: false,
    // Trazabilidad de origen y herencia (Regla de negocio clave)
    originalDate: '2026-12-07',
    originShiftId: 'shift-night',
    originShiftName: 'Turno Noche (Auditoría)',
    originUserId: 'u-rec-3',
    originUserName: 'Javier Soler',
    currentShiftId: 'shift-morning',
    currentUserId: 'u-rec-1',
    transferCount: 1,
    status: 'PENDING', // PENDING, IN_PROGRESS, COMPLETED, BLOCKED, PENDING_REVIEW
    lastTransferReason: 'Dependencia de terceros',
    comments: [
      {
        id: 'c-1',
        userId: 'u-rec-3',
        userName: 'Javier Soler',
        shiftName: 'Turno Noche (Auditoría)',
        timestamp: '2026-12-08 06:45',
        text: 'Huésped descansando, se deja nota en sistema para solicitar documento al bajar a desayunar.',
        type: 'TRANSFER'
      }
    ]
  },
  {
    id: 'inst-inherited-102',
    templateId: 'tpl-5',
    tenantId: INITIAL_TENANT.id,
    title: 'Reclamación factura proforma Agencia Viajes Sol',
    description: 'Confirmar transferencia bancaria recibida de 1.450€ correspondiente al grupo del fin de semana.',
    category: 'Facturación y Caja',
    frequency: 'WEEKLY',
    priority: 'HIGH',
    deadlineTime: '13:00',
    requiresAdminReview: true,
    // Heredada 2 turnos consecutivos (Tarde ayer -> Noche ayer -> Mañana hoy)
    originalDate: '2026-12-07',
    originShiftId: 'shift-afternoon',
    originShiftName: 'Turno Tarde',
    originUserId: 'u-rec-2',
    originUserName: 'Lucía Fernández',
    currentShiftId: 'shift-morning',
    currentUserId: 'u-rec-1',
    transferCount: 2,
    status: 'PENDING',
    lastTransferReason: 'Falta de información o recursos',
    comments: [
      {
        id: 'c-2a',
        userId: 'u-rec-2',
        userName: 'Lucía Fernández',
        shiftName: 'Turno Tarde',
        timestamp: '2026-12-07 22:50',
        text: 'Administración cerrada, sin acceso a extracto bancario actualizado.',
        type: 'TRANSFER'
      },
      {
        id: 'c-2b',
        userId: 'u-rec-3',
        userName: 'Javier Soler',
        shiftName: 'Turno Noche (Auditoría)',
        timestamp: '2026-12-08 06:50',
        text: 'Se mantiene pendiente para comprobar con bancos a partir de las 09:00h.',
        type: 'TRANSFER'
      }
    ]
  }
];

const INITIAL_AUDIT_LOGS = [
  {
    id: 'log-1',
    timestamp: '2026-12-07 22:52',
    userId: 'u-rec-2',
    userName: 'Lucía Fernández',
    role: 'RECEPTIONIST',
    action: 'SHIFT_CLOSED',
    entity: 'Turno Tarde (2026-12-07)',
    details: 'Cierre de turno completado. 4 completadas, 1 transferida al Turno Noche.'
  },
  {
    id: 'log-2',
    timestamp: '2026-12-08 06:55',
    userId: 'u-rec-3',
    userName: 'Javier Soler',
    role: 'RECEPTIONIST',
    action: 'SHIFT_CLOSED',
    entity: 'Turno Noche (2026-12-07/08)',
    details: 'Cierre de turno nocturno completado. 3 completadas, 2 transferidas al Turno Mañana.'
  },
  {
    id: 'log-3',
    timestamp: '2026-12-08 08:35',
    userId: 'u-admin-1',
    userName: 'Elena Rostova',
    role: 'ADMIN',
    action: 'TEMPLATE_VERIFIED',
    entity: 'Planificación Anual',
    details: 'Verificación de tareas periódicas programadas para diciembre 2026.'
  }
];

const INITIAL_SHIFT_REPORTS = [
  {
    id: 'rep-1',
    date: '2026-12-07',
    shiftId: 'shift-night',
    shiftName: 'Turno Noche (Auditoría)',
    userId: 'u-rec-3',
    userName: 'Javier Soler',
    startedAt: '2026-12-07 22:55',
    closedAt: '2026-12-08 06:55',
    totalTasks: 5,
    completedCount: 3,
    pendingTransferredCount: 2,
    blockedCount: 0,
    inheritedCount: 1,
    complianceRate: 60,
    generalNotes: 'Auditoría nocturna cuadrada sin incidencias. Queda pendiente pasaporte hab. 402 y verificación transferencia agencia.',
    taskSnapshots: [
      { title: 'Envío de fichero de viajeros (SES.HOSPEDAJES)', status: 'COMPLETED', origin: 'Turno Actual' },
      { title: 'Auditoría nocturna y producción diaria del PMS', status: 'COMPLETED', origin: 'Turno Actual' },
      { title: 'Arqueo de caja y cierre parcial de TPV', status: 'COMPLETED', origin: 'Turno Actual' },
      { title: 'Incidencia Check-in Hab. 402 - Pasaporte ilegible', status: 'PENDING', origin: 'Turno Actual', reason: 'Dependencia de terceros' },
      { title: 'Reclamación factura proforma Agencia Viajes Sol', status: 'PENDING', origin: 'Heredada (Turno Tarde)', reason: 'Falta de información o recursos' }
    ]
  }
];

const PENDING_REASONS = [
  'Falta de tiempo',
  'Prioridad de otras tareas',
  'Incidencia operativa',
  'Dependencia de terceros',
  'Falta de información o recursos',
  'Otro motivo'
];

// ============================================================================
// 2. UTILIDADES DE CALENDARIO REAL Y CONTINUIDAD OPERATIVA
// ============================================================================

/**
 * Evalúa si una plantilla periódica debe ejecutarse en una fecha real dada
 * Cumple Regla 12: Cálculo con fechas reales para quincenal y anual.
 */
function shouldTemplateRunOnDate(template, dateStr) {
  if (!template.active) return false;
  const targetDate = new Date(dateStr + 'T12:00:00');
  const dayOfWeek = targetDate.getDay(); // 0 = Dom, 1 = Lun, 2 = Mar...
  const month = targetDate.getMonth() + 1;
  const dayOfMonth = targetDate.getDate();

  switch (template.frequency) {
    case 'DAILY':
      return true;
    case 'WEEKLY':
      return (template.scheduleConfig?.daysOfWeek || []).includes(dayOfWeek);
    case 'BIWEEKLY': {
      if (!template.scheduleConfig?.anchorDate) return false;
      const anchor = new Date(template.scheduleConfig.anchorDate + 'T12:00:00');
      const diffMs = targetDate.getTime() - anchor.getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays % 14 === 0;
    }
    case 'ANNUAL':
      return (
        template.scheduleConfig?.month === month &&
        template.scheduleConfig?.day === dayOfMonth
      );
    default:
      return false;
  }
}

/**
 * Calcula duración real de un turno contemplando cruce de medianoche (Regla 11)
 */
function calculateShiftDuration(startTime, endTime) {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  let startMins = sh * 60 + sm;
  let endMins = eh * 60 + em;
  const crossesMidnight = endMins <= startMins;
  if (crossesMidnight) {
    endMins += 24 * 60;
  }
  const totalMins = endMins - startMins;
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return {
    crossesMidnight,
    totalMinutes: totalMins,
    formatted: `${hours}h${mins > 0 ? ` ${mins}m` : ''}`
  };
}

// ============================================================================
// 3. COMPONENTE PRINCIPAL DE LA APLICACIÓN
// ============================================================================

export default function App() {
  // Estado de Sesión y Navegación
  const [currentUser, setCurrentUser] = useState(INITIAL_USERS[1]); // Inicia como Carlos Mendoza (Recepcionista)
  const [activeTab, setActiveTab] = useState('workbench'); // workbench | admin_dashboard | tasks_master | shifts_admin | users_admin | reports | audit
  const [operationalDate, setOperationalDate] = useState('2026-12-08');

  // Persistencia en memoria (Base de datos relacional simulada en cliente)
  const [users, setUsers] = useState(INITIAL_USERS);
  const [shifts, setShifts] = useState(INITIAL_SHIFTS);
  const [templates, setTemplates] = useState(INITIAL_TASK_TEMPLATES);
  const [taskInstances, setTaskInstances] = useState(INITIAL_TASK_INSTANCES);
  const [auditLogs, setAuditLogs] = useState(INITIAL_AUDIT_LOGS);
  const [shiftReports, setShiftReports] = useState(INITIAL_SHIFT_REPORTS);

  // Estado del Turno Activo del Recepcionista
  const [activeShiftSession, setActiveShiftSession] = useState(null);
  const [selectedShiftToStart, setSelectedShiftToStart] = useState('shift-morning');

  // Modales y Notificaciones
  const [toast, setToast] = useState(null);
  const [selectedTaskModal, setSelectedTaskModal] = useState(null);
  const [isClosingShiftModal, setIsClosingShiftModal] = useState(false);
  const [closeShiftJustifications, setCloseShiftJustifications] = useState({});
  const [closeShiftGeneralNotes, setCloseShiftGeneralNotes] = useState('');
  const [viewingReportModal, setViewingReportModal] = useState(null);
  const [viewingTaskHistoryModal, setViewingTaskHistoryModal] = useState(null);

  // Estados para Formularios de Administración
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [editingShift, setEditingShift] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  // Filtros de Informes y Supervisión
  const [reportFilterEmployee, setReportFilterEmployee] = useState('ALL');
  const [reportFilterShift, setReportFilterShift] = useState('ALL');
  const [reportFilterPeriod, setReportFilterPeriod] = useState('ALL');

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const addAuditLog = (action, entity, details, userOverride = null) => {
    const actor = userOverride || currentUser;
    const now = new Date();
    const timeStr = `${operationalDate} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const newLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      timestamp: timeStr,
      userId: actor.id,
      userName: actor.name,
      role: actor.role,
      action,
      entity,
      details
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // Cambio rápido de perfil (Simulador de acceso multi-rol para pruebas de validación)
  const handleSwitchUser = (userId) => {
    const target = users.find((u) => u.id === userId);
    if (!target || !target.active) {
      showToast('Esta cuenta de usuario está desactivada.', 'error');
      return;
    }
    setCurrentUser(target);
    setActiveShiftSession(null);
    if (target.role === 'ADMIN') {
      setActiveTab('admin_dashboard');
    } else {
      setActiveTab('workbench');
      const userShift = shifts.find((s) => s.assignedUserIds.includes(target.id));
      if (userShift) setSelectedShiftToStart(userShift.id);
    }
    showToast(`Sesión iniciada como ${target.name} (${target.role === 'ADMIN' ? 'Dirección' : 'Recepción'})`, 'info');
  };

  // ============================================================================
  // 4. MOTOR DE INICIO DE TURNO Y CONTINUIDAD AUTOMÁTICA (MÓDULOS C Y D)
  // ============================================================================

  const handleStartShift = () => {
    const shiftObj = shifts.find((s) => s.id === selectedShiftToStart);
    if (!shiftObj) return;

    const now = new Date();
    const startTimeStr = `${operationalDate} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    // 1. Identificar tareas pendientes heredadas de turnos anteriores (SIN DUPLICAR - Regla 5)
    // Todas las tareas activas no completadas que están esperando en cola operativa se asignan al turno que arranca
    const updatedInstances = taskInstances.map((inst) => {
      if (inst.status !== 'COMPLETED') {
        return {
          ...inst,
          currentShiftId: shiftObj.id,
          currentUserId: currentUser.id
        };
      }
      return inst;
    });

    // 2. Generar tareas periódicas correspondientes a este turno y fecha (Reglas 3 y 12)
    const existingKeys = new Set(
      updatedInstances
        .filter((i) => i.originalDate === operationalDate && i.originShiftId === shiftObj.id)
        .map((i) => i.templateId)
    );

    const newlyGenerated = [];
    templates.forEach((tpl) => {
      if (
        tpl.active &&
        tpl.shiftIds.includes(shiftObj.id) &&
        shouldTemplateRunOnDate(tpl, operationalDate) &&
        !existingKeys.has(tpl.id)
      ) {
        newlyGenerated.push({
          id: `inst-${Date.now()}-${tpl.id}-${Math.random().toString(36).substr(2, 4)}`,
          templateId: tpl.id,
          tenantId: INITIAL_TENANT.id,
          title: tpl.title,
          description: tpl.description,
          category: tpl.category,
          frequency: tpl.frequency,
          priority: tpl.priority,
          deadlineTime: tpl.deadlineTime,
          requiresAdminReview: tpl.requiresAdminReview,
          instructions: tpl.instructions,
          originalDate: operationalDate,
          originShiftId: shiftObj.id,
          originShiftName: shiftObj.name,
          originUserId: currentUser.id,
          originUserName: currentUser.name,
          currentShiftId: shiftObj.id,
          currentUserId: currentUser.id,
          transferCount: 0,
          status: 'PENDING',
          lastTransferReason: null,
          comments: []
        });
      }
    });

    const finalInstances = [...updatedInstances, ...newlyGenerated];
    setTaskInstances(finalInstances);

    const session = {
      id: `sess-${Date.now()}`,
      shiftId: shiftObj.id,
      shiftName: shiftObj.name,
      startTime: shiftObj.startTime,
      endTime: shiftObj.endTime,
      crossesMidnight: shiftObj.crossesMidnight,
      userId: currentUser.id,
      userName: currentUser.name,
      startedAt: startTimeStr,
      date: operationalDate
    };
    setActiveShiftSession(session);

    const inheritedCount = updatedInstances.filter(
      (i) => i.status !== 'COMPLETED' && i.transferCount > 0
    ).length;

    addAuditLog(
      'SHIFT_STARTED',
      `${shiftObj.name} (${operationalDate})`,
      `Turno iniciado por ${currentUser.name}. ${newlyGenerated.length} tareas generadas, ${inheritedCount} heredadas activas.`
    );

    showToast(
      `Turno iniciado: ${newlyGenerated.length} tareas del turno + ${inheritedCount} heredadas pendientes.`,
      'success'
    );
  };

  // Tareas visibles para el recepcionista en su turno activo (Regla 2)
  const myShiftTasks = useMemo(() => {
    if (!activeShiftSession) return [];
    return taskInstances.filter(
      (t) =>
        t.currentShiftId === activeShiftSession.shiftId &&
        (t.status !== 'COMPLETED' || t.completedInSessionId === activeShiftSession.id)
    );
  }, [taskInstances, activeShiftSession]);

  // Actualizar estado o añadir comentario a una tarea
  const handleUpdateTaskStatus = (taskId, newStatus, commentText = '', blockReason = '') => {
    const now = new Date();
    const timeStr = `${operationalDate} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    setTaskInstances((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;

        // Si requiere validación de dirección y el recepcionista la marca como completada, pasa a PENDING_REVIEW
        let effectiveStatus = newStatus;
        if (newStatus === 'COMPLETED' && task.requiresAdminReview && currentUser.role !== 'ADMIN') {
          effectiveStatus = 'PENDING_REVIEW';
        }

        const newComments = [...task.comments];
        if (commentText.trim() || blockReason) {
          newComments.push({
            id: `c-${Date.now()}`,
            userId: currentUser.id,
            userName: currentUser.name,
            shiftName: activeShiftSession ? activeShiftSession.shiftName : 'Dirección',
            timestamp: timeStr,
            text: blockReason ? `[${blockReason}] ${commentText}` : commentText,
            type: effectiveStatus === 'BLOCKED' ? 'BLOCK' : 'UPDATE'
          });
        }

        addAuditLog(
          'TASK_STATUS_CHANGED',
          task.title,
          `Estado cambiado de ${task.status} a ${effectiveStatus}. ${commentText ? 'Nota: ' + commentText : ''}`
        );

        return {
          ...task,
          status: effectiveStatus,
          completedInSessionId:
            effectiveStatus === 'COMPLETED' || effectiveStatus === 'PENDING_REVIEW'
              ? activeShiftSession?.id
              : null,
          completedAt:
            effectiveStatus === 'COMPLETED' || effectiveStatus === 'PENDING_REVIEW'
              ? timeStr
              : null,
          completedBy:
            effectiveStatus === 'COMPLETED' || effectiveStatus === 'PENDING_REVIEW'
              ? currentUser.name
              : null,
          comments: newComments
        };
      })
    );

    showToast('Estado de tarea actualizado y registrado en historial.', 'success');
  };

  // ============================================================================
  // 5. CIERRE DE TURNO OBLIGATORIO Y TRANSFERENCIA DE PENDIENTES (MÓDULO E)
  // ============================================================================

  const openCloseShiftModal = () => {
    const uncompleted = myShiftTasks.filter(
      (t) => t.status !== 'COMPLETED' && t.status !== 'PENDING_REVIEW'
    );
    const initialJust = {};
    uncompleted.forEach((t) => {
      initialJust[t.id] = {
        reason: t.lastTransferReason || 'Falta de tiempo',
        note: ''
      };
    });
    setCloseShiftJustifications(initialJust);
    setCloseShiftGeneralNotes('');
    setIsClosingShiftModal(true);
  };

  const handleConfirmCloseShift = () => {
    const uncompleted = myShiftTasks.filter(
      (t) => t.status !== 'COMPLETED' && t.status !== 'PENDING_REVIEW'
    );

    // Validar que todas las tareas no completadas tienen motivo justificado (Regla 7)
    for (const task of uncompleted) {
      const just = closeShiftJustifications[task.id];
      if (!just || !just.reason) {
        showToast(`Debes seleccionar un motivo para la tarea pendiente: "${task.title}"`, 'error');
        return;
      }
    }

    const now = new Date();
    const closedAtStr = `${operationalDate} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    // Determinar el siguiente turno lógico para transferir las pendientes
    const currentShiftIndex = shifts.findIndex((s) => s.id === activeShiftSession.shiftId);
    const nextShift = shifts[(currentShiftIndex + 1) % shifts.length];

    // Actualizar tareas: las no completadas incrementan transferCount y conservan toda su trazabilidad
    setTaskInstances((prev) =>
      prev.map((task) => {
        const isInCurrentSession = myShiftTasks.some((m) => m.id === task.id);
        if (!isInCurrentSession) return task;

        if (task.status === 'COMPLETED' || task.status === 'PENDING_REVIEW') {
          return task;
        }

        const just = closeShiftJustifications[task.id];
        const updatedComments = [
          ...task.comments,
          {
            id: `c-tr-${Date.now()}-${task.id}`,
            userId: currentUser.id,
            userName: currentUser.name,
            shiftName: activeShiftSession.shiftName,
            timestamp: closedAtStr,
            text: `Transferida al ${nextShift.name}. Motivo: ${just.reason}. ${just.note ? 'Obs: ' + just.note : ''}`,
            type: 'TRANSFER'
          }
        ];

        return {
          ...task,
          currentShiftId: nextShift.id,
          currentUserId: null, // Queda en espera de que el siguiente recepcionista inicie turno
          transferCount: task.transferCount + 1,
          lastTransferReason: just.reason,
          status: task.status === 'BLOCKED' ? 'BLOCKED' : 'PENDING',
          comments: updatedComments
        };
      })
    );

    // Generar Informe Inmutable de Cierre de Turno (Regla 8)
    const completedCount = myShiftTasks.filter(
      (t) => t.status === 'COMPLETED' || t.status === 'PENDING_REVIEW'
    ).length;
    const blockedCount = myShiftTasks.filter((t) => t.status === 'BLOCKED').length;
    const inheritedCount = myShiftTasks.filter((t) => t.transferCount > 0).length;
    const totalTasks = myShiftTasks.length;
    const complianceRate = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 100;

    const newReport = {
      id: `rep-${Date.now()}`,
      date: activeShiftSession.date,
      shiftId: activeShiftSession.shiftId,
      shiftName: activeShiftSession.shiftName,
      userId: currentUser.id,
      userName: currentUser.name,
      startedAt: activeShiftSession.startedAt,
      closedAt: closedAtStr,
      totalTasks,
      completedCount,
      pendingTransferredCount: uncompleted.length,
      blockedCount,
      inheritedCount,
      complianceRate,
      generalNotes: closeShiftGeneralNotes || 'Sin observaciones generales adicionales.',
      taskSnapshots: myShiftTasks.map((t) => ({
        title: t.title,
        status: t.status,
        origin: t.transferCount > 0 ? `Heredada (${t.originShiftName})` : 'Turno Actual',
        reason: closeShiftJustifications[t.id]?.reason || null,
        note: closeShiftJustifications[t.id]?.note || null
      }))
    };

    setShiftReports((prev) => [newReport, ...prev]);

    addAuditLog(
      'SHIFT_CLOSED',
      `${activeShiftSession.shiftName} (${activeShiftSession.date})`,
      `Cierre confirmado. Completadas: ${completedCount}/${totalTasks} (${complianceRate}%). Transferidas: ${uncompleted.length} hacia ${nextShift.name}.`
    );

    // Si cerró el turno de noche, sugerir avance de fecha operativa
    if (activeShiftSession.crossesMidnight) {
      const d = new Date(operationalDate + 'T12:00:00');
      d.setDate(d.getDate() + 1);
      const nextDateStr = d.toISOString().split('T')[0];
      setOperationalDate(nextDateStr);
    }

    setIsClosingShiftModal(false);
    setActiveShiftSession(null);
    setViewingReportModal(newReport);
    showToast('Turno cerrado correctamente. Informe generado y pendientes transferidos.', 'success');
  };

  // ============================================================================
  // 6. ACCIONES DE ADMINISTRACIÓN (MÓDULOS A, B, F, G)
  // ============================================================================

  const handleSaveTemplate = (e) => {
    e.preventDefault();
    if (!editingTemplate.title.trim()) return;

    if (editingTemplate.id) {
      setTemplates((prev) =>
        prev.map((t) => (t.id === editingTemplate.id ? editingTemplate : t))
      );
      addAuditLog('TEMPLATE_UPDATED', editingTemplate.title, 'Tarea maestra modificada por Dirección.');
      showToast('Tarea maestra actualizada.', 'success');
    } else {
      const created = {
        ...editingTemplate,
        id: `tpl-${Date.now()}`,
        tenantId: INITIAL_TENANT.id
      };
      setTemplates((prev) => [created, ...prev]);
      addAuditLog('TEMPLATE_CREATED', created.title, `Nueva tarea ${created.frequency} creada por Dirección.`);
      showToast('Nueva tarea maestra creada.', 'success');
    }
    setEditingTemplate(null);
  };

  const handleSaveShift = (e) => {
    e.preventDefault();
    const dur = calculateShiftDuration(editingShift.startTime, editingShift.endTime);
    const shiftPayload = {
      ...editingShift,
      crossesMidnight: dur.crossesMidnight
    };

    if (shiftPayload.id) {
      setShifts((prev) => prev.map((s) => (s.id === shiftPayload.id ? shiftPayload : s)));
      addAuditLog('SHIFT_CONFIG_UPDATED', shiftPayload.name, `Horario actualizado: ${shiftPayload.startTime} - ${shiftPayload.endTime}`);
      showToast('Configuración de turno actualizada.', 'success');
    } else {
      const created = {
        ...shiftPayload,
        id: `shift-${Date.now()}`,
        tenantId: INITIAL_TENANT.id
      };
      setShifts((prev) => [...prev, created]);
      addAuditLog('SHIFT_CONFIG_CREATED', created.name, `Nuevo turno creado: ${created.startTime} - ${created.endTime}`);
      showToast('Nuevo turno creado.', 'success');
    }
    setEditingShift(null);
  };

  const handleSaveUser = (e) => {
    e.preventDefault();
    if (editingUser.id) {
      setUsers((prev) => prev.map((u) => (u.id === editingUser.id ? editingUser : u)));
      addAuditLog('USER_UPDATED', editingUser.name, `Datos o permisos actualizados (Rol: ${editingUser.role}, Activo: ${editingUser.active}).`);
      showToast('Usuario actualizado correctamente.', 'success');
    } else {
      const initials = editingUser.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
      const created = {
        ...editingUser,
        id: `u-${Date.now()}`,
        tenantId: INITIAL_TENANT.id,
        avatar: initials || 'US',
        lastLogin: 'Nunca'
      };
      setUsers((prev) => [...prev, created]);
      addAuditLog('USER_CREATED', created.name, `Nuevo empleado registrado con rol ${created.role}.`);
      showToast('Empleado creado correctamente.', 'success');
    }
    setEditingUser(null);
  };

  const handleApproveAdminReview = (taskId) => {
    setTaskInstances((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        addAuditLog('ADMIN_REVIEW_APPROVED', t.title, 'Dirección validó y aprobó la ejecución de la tarea.');
        return {
          ...t,
          status: 'COMPLETED',
          comments: [
            ...t.comments,
            {
              id: `c-adm-${Date.now()}`,
              userId: currentUser.id,
              userName: currentUser.name,
              shiftName: 'Dirección',
              timestamp: `${operationalDate} 12:00`,
              text: 'Validación de Dirección aprobada.',
              type: 'APPROVAL'
            }
          ]
        };
      })
    );
    showToast('Tarea validada y marcada como Completada.', 'success');
  };

  // Exportación CSV compatible con Excel
  const handleExportCSV = () => {
    const headers = ['Fecha', 'Turno', 'Empleado', 'Total Tareas', 'Completadas', 'Transferidas', 'Bloqueadas', '% Cumplimiento'];
    const rows = shiftReports.map((r) => [
      r.date,
      `"${r.shiftName}"`,
      `"${r.userName}"`,
      r.totalTasks,
      r.completedCount,
      r.pendingTransferredCount,
      r.blockedCount,
      `${r.complianceRate}%`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `informe_operativo_recepcion_${operationalDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addAuditLog('REPORT_EXPORTED', 'Informes de Cierre', 'Exportación de datos operativos en formato Excel/CSV.');
    showToast('Informe exportado en formato compatible con Excel (.csv).', 'success');
  };

  // ============================================================================
  // 7. COMPONENTES AUXILIARES DE UI (BADGES, ESTADOS, PRIORIDADES)
  // ============================================================================

  const getPriorityBadge = (priority) => {
    const map = {
      URGENT: { label: 'Urgente', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
      HIGH: { label: 'Alta', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
      MEDIUM: { label: 'Media', cls: 'bg-sky-100 text-sky-800 border-sky-200' },
      LOW: { label: 'Baja', cls: 'bg-slate-100 text-slate-700 border-slate-200' }
    };
    const item = map[priority] || map.MEDIUM;
    return (
      <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${item.cls}`}>
        {item.label}
      </span>
    );
  };

  const getStatusBadge = (status) => {
    const map = {
      PENDING: { label: 'Pendiente', cls: 'bg-slate-100 text-slate-700 border-slate-300', icon: Clock },
      IN_PROGRESS: { label: 'En curso', cls: 'bg-blue-100 text-blue-800 border-blue-200', icon: RefreshCw },
      COMPLETED: { label: 'Completada', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: CheckCircle2 },
      BLOCKED: { label: 'Bloqueada', cls: 'bg-rose-100 text-rose-800 border-rose-200', icon: AlertTriangle },
      PENDING_REVIEW: { label: 'Pendiente Revisión', cls: 'bg-purple-100 text-purple-800 border-purple-200', icon: ShieldCheck }
    };
    const item = map[status] || map.PENDING;
    const Icon = item.icon;
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${item.cls}`}>
        <Icon className="w-3.5 h-3.5" />
        {item.label}
      </span>
    );
  };

  const getFrequencyLabel = (freq) => {
    const map = {
      DAILY: 'Diaria',
      WEEKLY: 'Semanal',
      BIWEEKLY: 'Quincenal',
      ANNUAL: 'Anual'
    };
    return map[freq] || freq;
  };

  // Estadísticas globales para Dirección
  const globalStats = useMemo(() => {
    const activePending = taskInstances.filter((t) => t.status !== 'COMPLETED');
    const inheritedActive = activePending.filter((t) => t.transferCount > 0);
    const pendingReview = taskInstances.filter((t) => t.status === 'PENDING_REVIEW');
    const avgCompliance =
      shiftReports.length > 0
        ? Math.round(shiftReports.reduce((acc, r) => acc + r.complianceRate, 0) / shiftReports.length)
        : 100;

    return {
      activePendingCount: activePending.length,
      inheritedActiveCount: inheritedActive.length,
      pendingReviewCount: pendingReview.length,
      avgCompliance
    };
  }, [taskInstances, shiftReports]);

  // ============================================================================
  // 8. RENDERIZADO PRINCIPAL DE LA INTERFAZ
  // ============================================================================

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* NOTIFICACIÓN FLOTANTE (TOAST) */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border transition-all ${
            toast.type === 'error'
              ? 'bg-rose-900 text-white border-rose-700'
              : toast.type === 'info'
              ? 'bg-slate-900 text-white border-slate-700'
              : 'bg-emerald-900 text-white border-emerald-700'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-300 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
          )}
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}

      {/* BARRA SUPERIOR OPERATIVA Y SELECTOR DE SESIÓN */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Identidad del Hotel y SaaS */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-base sm:text-lg text-white">
                  HotelOps <span className="text-amber-400 font-normal">FrontDesk</span>
                </span>
                <span className="hidden md:inline-block text-[11px] uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  {INITIAL_TENANT.name}
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Fecha Operativa: <strong className="text-slate-200">{operationalDate}</strong> • Continuidad entre turnos activa
              </p>
            </div>
          </div>

          {/* Control de Fecha Operativa + Selector de Usuario (Control de Roles RBAC) */}
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden lg:flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
              <Calendar className="w-4 h-4 text-amber-400" />
              <span className="text-xs text-slate-300">Fecha Sistema:</span>
              <input
                type="date"
                value={operationalDate}
                onChange={(e) => setOperationalDate(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  currentUser.role === 'ADMIN'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-sky-500 text-white'
                }`}
              >
                {currentUser.avatar}
              </div>
              <div className="flex flex-col">
                <select
                  aria-label="Cambiar usuario activo"
                  value={currentUser.id}
                  onChange={(e) => handleSwitchUser(e.target.value)}
                  className="bg-transparent text-xs sm:text-sm font-semibold text-white focus:outline-none cursor-pointer pr-1"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id} className="bg-slate-900 text-white">
                      {u.name} ({u.role === 'ADMIN' ? 'Dirección' : 'Recepción'}) {!u.active ? '[Inactivo]' : ''}
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-400 leading-none">
                  {currentUser.role === 'ADMIN' ? 'Acceso Total Administrador' : 'Panel Operativo Recepción'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* NAVEGACIÓN SECUNDARIA BASADA EN ROLES (RBAC ESTRICTO - Regla 1 y 9) */}
        <div className="bg-slate-800/70 border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto py-1.5">
            {currentUser.role === 'RECEPTIONIST' ? (
              <>
                <button
                  onClick={() => setActiveTab('workbench')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === 'workbench'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <ClipboardList className="w-4 h-4" />
                  Mi Turno y Tareas
                </button>
                <button
                  onClick={() => setActiveTab('shift_history_rec')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === 'shift_history_rec'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  Mis Cierres Anteriores
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setActiveTab('admin_dashboard')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === 'admin_dashboard'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  Supervisión General
                </button>
                <button
                  onClick={() => setActiveTab('tasks_master')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === 'tasks_master'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <CheckSquare className="w-4 h-4" />
                  Catálogo de Tareas
                </button>
                <button
                  onClick={() => setActiveTab('shifts_admin')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === 'shifts_admin'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  Turnos y Horarios
                </button>
                <button
                  onClick={() => setActiveTab('users_admin')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === 'users_admin'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Equipo y Permisos
                </button>
                <button
                  onClick={() => setActiveTab('reports')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === 'reports'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  Informes de Cierre
                </button>
                <button
                  onClick={() => setActiveTab('audit')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === 'audit'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <History className="w-4 h-4" />
                  Auditoría y Trazabilidad
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* ====================================================================
            VISTA 1: PANEL DEL RECEPCIONISTA (MÓDULOS C, D Y E)
           ==================================================================== */}
        {currentUser.role === 'RECEPTIONIST' && activeTab === 'workbench' && (
          <div className="space-y-6">
            {!activeShiftSession ? (
              /* PANTALLA DE INICIO DE TURNO */
              <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 mt-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                    <Play className="w-6 h-6" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-slate-900">
                      Hola, {currentUser.name}
                    </h1>
                    <p className="text-sm text-slate-500">
                      Inicia tu jornada operativa para recibir tus tareas y los pendientes del turno anterior.
                    </p>
                  </div>
                </div>

                {/* Alerta de tareas pendientes esperando relevo */}
                {taskInstances.filter((t) => t.status !== 'COMPLETED').length > 0 && (
                  <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                    <ArrowRightLeft className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-semibold text-amber-900">
                        Hay {taskInstances.filter((t) => t.status !== 'COMPLETED').length} tareas pendientes de relevo
                      </p>
                      <p className="text-amber-800 mt-0.5">
                        Al iniciar tu turno se incorporarán automáticamente a tu hoja de trabajo conservando su historial y prioridad.
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  <label className="block text-sm font-semibold text-slate-700">
                    Selecciona el turno que vas a cubrir ({operationalDate}):
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {shifts.map((shift) => {
                      const isSelected = selectedShiftToStart === shift.id;
                      const dur = calculateShiftDuration(shift.startTime, shift.endTime);
                      return (
                        <button
                          key={shift.id}
                          type="button"
                          onClick={() => setSelectedShiftToStart(shift.id)}
                          className={`p-4 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                              : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-sm">{shift.name}</span>
                            {shift.crossesMidnight && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                                +1 día
                              </span>
                            )}
                          </div>
                          <p className={`text-xs ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                            {shift.startTime} - {shift.endTime} ({dur.formatted})
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={handleStartShift}
                    className="w-full mt-4 py-3.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    Iniciar Turno y Cargar Hoja de Trabajo
                  </button>
                </div>
              </div>
            ) : (
              /* PANEL ACTIVO DEL RECEPCIONISTA */
              <div className="space-y-6">
                {/* Cabecera de Turno Activo y Acción Rápida de Cierre */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        TURNO EN CURSO
                      </span>
                      <h1 className="text-xl font-bold text-slate-900">
                        {activeShiftSession.shiftName}
                      </h1>
                      <span className="text-sm text-slate-500">
                        ({activeShiftSession.startTime} - {activeShiftSession.endTime}
                        {activeShiftSession.crossesMidnight ? ' • Cruza medianoche' : ''})
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">
                      Recepcionista: <strong className="text-slate-700">{activeShiftSession.userName}</strong> • Iniciado a las {activeShiftSession.startedAt}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right hidden sm:block mr-2">
                      <div className="text-xs text-slate-500">Progreso del turno</div>
                      <div className="text-lg font-bold text-slate-900">
                        {
                          myShiftTasks.filter(
                            (t) => t.status === 'COMPLETED' || t.status === 'PENDING_REVIEW'
                          ).length
                        }{' '}
                        / {myShiftTasks.length} completadas
                      </div>
                    </div>
                    <button
                      onClick={openCloseShiftModal}
                      className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-amber-400" />
                      Cerrar Turno y Relevar
                    </button>
                  </div>
                </div>

                {/* Resumen de Indicadores Rápidos */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="text-xs font-medium text-slate-500">Total Asignadas</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{myShiftTasks.length}</div>
                  </div>
                  <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200">
                    <div className="text-xs font-semibold text-amber-800 flex items-center gap-1">
                      <ArrowRightLeft className="w-3.5 h-3.5" /> Heredadas Turno Anterior
                    </div>
                    <div className="text-2xl font-bold text-amber-900 mt-1">
                      {myShiftTasks.filter((t) => t.transferCount > 0).length}
                    </div>
                  </div>
                  <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200">
                    <div className="text-xs font-semibold text-emerald-800">Completadas / En Revisión</div>
                    <div className="text-2xl font-bold text-emerald-900 mt-1">
                      {
                        myShiftTasks.filter(
                          (t) => t.status === 'COMPLETED' || t.status === 'PENDING_REVIEW'
                        ).length
                      }
                    </div>
                  </div>
                  <div className="bg-rose-50/70 p-4 rounded-xl border border-rose-200">
                    <div className="text-xs font-semibold text-rose-800">Pendientes / Bloqueadas</div>
                    <div className="text-2xl font-bold text-rose-900 mt-1">
                      {
                        myShiftTasks.filter(
                          (t) => t.status === 'PENDING' || t.status === 'IN_PROGRESS' || t.status === 'BLOCKED'
                        ).length
                      }
                    </div>
                  </div>
                </div>

                {/* Lista Operativa de Tareas (Priorizando Heredadas y Urgentes) */}
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <ClipboardList className="w-5 h-5 text-slate-600" />
                    Lista Operativa de Tareas ({myShiftTasks.length})
                  </h2>

                  {myShiftTasks.length === 0 ? (
                    <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
                      No hay tareas asignadas a este turno.
                    </div>
                  ) : (
                    myShiftTasks
                      .sort((a, b) => {
                        // Primero no completadas, luego heredadas, luego prioridad
                        const aDone = a.status === 'COMPLETED' || a.status === 'PENDING_REVIEW';
                        const bDone = b.status === 'COMPLETED' || b.status === 'PENDING_REVIEW';
                        if (aDone !== bDone) return aDone ? 1 : -1;
                        if (b.transferCount !== a.transferCount) return b.transferCount - a.transferCount;
                        return 0;
                      })
                      .map((task) => {
                        const isInherited = task.transferCount > 0;
                        const isDone = task.status === 'COMPLETED' || task.status === 'PENDING_REVIEW';

                        return (
                          <div
                            key={task.id}
                            className={`bg-white rounded-2xl border transition-all p-5 ${
                              isDone
                                ? 'border-slate-200 opacity-75 bg-slate-50/50'
                                : isInherited
                                ? 'border-amber-300 shadow-sm ring-1 ring-amber-200/60'
                                : 'border-slate-200 shadow-sm'
                            }`}
                          >
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                              {/* Información Principal de la Tarea */}
                              <div className="space-y-2 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  {/* Etiqueta de Procedencia (Turno Actual vs Heredada) */}
                                  {isInherited ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                      <ArrowRightLeft className="w-3 h-3" />
                                      Heredada ({task.transferCount}{' '}
                                      {task.transferCount === 1 ? 'traspaso' : 'traspasos'}) • Origen:{' '}
                                      {task.originShiftName}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                                      Turno Actual
                                    </span>
                                  )}

                                  {getPriorityBadge(task.priority)}
                                  {getStatusBadge(task.status)}

                                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                    {getFrequencyLabel(task.frequency)}
                                  </span>

                                  {task.deadlineTime && (
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                                      Límite: {task.deadlineTime}
                                    </span>
                                  )}

                                  {task.requiresAdminReview && (
                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                                      <ShieldCheck className="w-3 h-3" /> Requiere validación Dirección
                                    </span>
                                  )}
                                </div>

                                <h3
                                  className={`text-base font-bold ${
                                    isDone ? 'line-through text-slate-500' : 'text-slate-900'
                                  }`}
                                >
                                  {task.title}
                                </h3>
                                <p className="text-sm text-slate-600">{task.description}</p>

                                {/* Trazabilidad de herencia si viene de turnos anteriores */}
                                {isInherited && (
                                  <div className="mt-2 p-3 rounded-xl bg-amber-50/80 border border-amber-200/80 text-xs text-amber-950 space-y-1">
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 font-medium">
                                      <span>
                                        <strong>Asignada originalmente:</strong> {task.originalDate} (
                                        {task.originShiftName})
                                      </span>
                                      <span>
                                        <strong>Responsable inicial:</strong> {task.originUserName}
                                      </span>
                                      {task.lastTransferReason && (
                                        <span>
                                          <strong>Último motivo pendiente:</strong> {task.lastTransferReason}
                                        </span>
                                      )}
                                    </div>
                                    {task.comments.length > 0 && (
                                      <div className="pt-1 border-t border-amber-200/60 text-amber-900">
                                        <strong>Última nota:</strong> "
                                        {task.comments[task.comments.length - 1].text}" (
                                        {task.comments[task.comments.length - 1].userName})
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Botones de Acción Rápida para el Recepcionista */}
                              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                                {!isDone && (
                                  <>
                                    <button
                                      onClick={() => handleUpdateTaskStatus(task.id, 'COMPLETED')}
                                      className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                                    >
                                      <Check className="w-4 h-4" />
                                      Completar
                                    </button>

                                    {task.status === 'PENDING' && (
                                      <button
                                        onClick={() => handleUpdateTaskStatus(task.id, 'IN_PROGRESS')}
                                        className="px-3 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs border border-blue-200 transition-colors cursor-pointer"
                                      >
                                        En curso
                                      </button>
                                    )}
                                  </>
                                )}

                                <button
                                  onClick={() => setSelectedTaskModal(task)}
                                  className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                  Gestionar / Notas ({task.comments.length})
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* VISTA HISTORIAL DE CIERRES PARA RECEPCIONISTA */}
        {currentUser.role === 'RECEPTIONIST' && activeTab === 'shift_history_rec' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Mis Informes de Cierre de Turno</h2>
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="p-4">Fecha</th>
                    <th className="p-4">Turno</th>
                    <th className="p-4">Completadas</th>
                    <th className="p-4">Transferidas</th>
                    <th className="p-4">Cumplimiento</th>
                    <th className="p-4 text-right">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shiftReports
                    .filter((r) => r.userId === currentUser.id)
                    .map((rep) => (
                      <tr key={rep.id} className="hover:bg-slate-50">
                        <td className="p-4 font-medium">{rep.date}</td>
                        <td className="p-4">{rep.shiftName}</td>
                        <td className="p-4 text-emerald-700 font-semibold">
                          {rep.completedCount} / {rep.totalTasks}
                        </td>
                        <td className="p-4 text-amber-700 font-semibold">
                          {rep.pendingTransferredCount}
                        </td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100">
                            {rep.complianceRate}%
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => setViewingReportModal(rep)}
                            className="text-sky-600 hover:text-sky-800 font-semibold text-xs inline-flex items-center gap-1"
                          >
                            <Eye className="w-4 h-4" /> Ver Acta
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ====================================================================
            VISTA 2: DASHBOARD DE SUPERVISIÓN DE DIRECCIÓN (MÓDULOS F Y G)
           ==================================================================== */}
        {currentUser.role === 'ADMIN' && activeTab === 'admin_dashboard' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  Panel de Supervisión Operativa
                </h1>
                <p className="text-sm text-slate-500">
                  Control en tiempo real del departamento de recepción, continuidad entre turnos y cumplimiento.
                </p>
              </div>
              <button
                onClick={handleExportCSV}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center gap-2 self-start cursor-pointer"
              >
                <Download className="w-4 h-4 text-amber-400" />
                Exportar Informe Excel
              </button>
            </div>

            {/* KPIs Principales de Dirección */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                  <span>Cumplimiento Medio</span>
                  <BarChart3 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-3xl font-bold text-slate-900 mt-2">
                  {globalStats.avgCompliance}%
                </div>
                <p className="text-xs text-slate-500 mt-1">Sobre {shiftReports.length} turnos cerrados</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                  <span>Tareas Pendientes Activas</span>
                  <Clock className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-3xl font-bold text-slate-900 mt-2">
                  {globalStats.activePendingCount}
                </div>
                <p className="text-xs text-amber-700 font-medium mt-1">
                  {globalStats.inheritedActiveCount} arrastradas de turnos previos
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                  <span>Pendientes Validación</span>
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                </div>
                <div className="text-3xl font-bold text-purple-900 mt-2">
                  {globalStats.pendingReviewCount}
                </div>
                <p className="text-xs text-slate-500 mt-1">Requieren firma de Dirección</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                  <span>Equipo Recepción Activo</span>
                  <Users className="w-4 h-4 text-sky-600" />
                </div>
                <div className="text-3xl font-bold text-slate-900 mt-2">
                  {users.filter((u) => u.role === 'RECEPTIONIST' && u.active).length}
                </div>
                <p className="text-xs text-slate-500 mt-1">{shifts.length} turnos configurados</p>
              </div>
            </div>

            {/* Tareas Pendientes de Validación por Dirección */}
            {taskInstances.filter((t) => t.status === 'PENDING_REVIEW').length > 0 && (
              <div className="bg-purple-50 border border-purple-200 rounded-2xl p-5 space-y-3">
                <h2 className="text-base font-bold text-purple-950 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-purple-700" />
                  Tareas Ejecutadas Pendientes de Validación de Dirección
                </h2>
                <div className="space-y-2">
                  {taskInstances
                    .filter((t) => t.status === 'PENDING_REVIEW')
                    .map((task) => (
                      <div
                        key={task.id}
                        className="bg-white p-4 rounded-xl border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{task.title}</div>
                          <div className="text-xs text-slate-500">
                            Completada por <strong>{task.completedBy}</strong> el {task.completedAt}
                          </div>
                        </div>
                        <button
                          onClick={() => handleApproveAdminReview(task.id)}
                          className="px-4 py-2 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold cursor-pointer self-start sm:self-center"
                        >
                          Aprobar y Cerrar Tarea
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Monitor de Continuidad: Tareas Heredadas y Trazabilidad Completa */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Monitor de Continuidad Operativa (Tareas Activas y Heredadas)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Haz clic en el historial de cualquier tarea para reconstruir su recorrido completo entre turnos.
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs uppercase">
                    <tr>
                      <th className="p-4">Tarea</th>
                      <th className="p-4">Origen</th>
                      <th className="p-4">Turno Actual</th>
                      <th className="p-4">Traspasos</th>
                      <th className="p-4">Estado</th>
                      <th className="p-4 text-right">Trazabilidad</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {taskInstances.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50">
                        <td className="p-4">
                          <div className="font-semibold text-slate-900">{t.title}</div>
                          <div className="text-xs text-slate-500">{t.category}</div>
                        </td>
                        <td className="p-4 text-xs">
                          <div className="font-medium text-slate-800">{t.originShiftName}</div>
                          <div className="text-slate-500">
                            {t.originalDate} • {t.originUserName}
                          </div>
                        </td>
                        <td className="p-4 text-xs font-medium text-slate-700">
                          {shifts.find((s) => s.id === t.currentShiftId)?.name || 'En cola'}
                        </td>
                        <td className="p-4">
                          {t.transferCount > 0 ? (
                            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                              {t.transferCount} {t.transferCount === 1 ? 'vez' : 'veces'}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">0</span>
                          )}
                        </td>
                        <td className="p-4">{getStatusBadge(t.status)}</td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => setViewingTaskHistoryModal(t)}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" /> Recorrido
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Rendimiento por Empleado */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                Cumplimiento Individual por Recepcionista
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {users
                  .filter((u) => u.role === 'RECEPTIONIST')
                  .map((emp) => {
                    const empReports = shiftReports.filter((r) => r.userId === emp.id);
                    const totalCompleted = empReports.reduce((a, b) => a + b.completedCount, 0);
                    const totalAssigned = empReports.reduce((a, b) => a + b.totalTasks, 0);
                    const rate =
                      totalAssigned > 0 ? Math.round((totalCompleted / totalAssigned) * 100) : 100;

                    return (
                      <div key={emp.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-full bg-sky-600 text-white font-bold flex items-center justify-center text-sm">
                            {emp.avatar}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-sm">{emp.name}</div>
                            <div className="text-xs text-slate-500">{emp.department}</div>
                          </div>
                        </div>
                        <div className="flex justify-between text-xs text-slate-600 mb-1">
                          <span>Turnos cerrados: {empReports.length}</span>
                          <span className="font-bold text-slate-900">{rate}% cumplimiento</span>
                        </div>
                        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            VISTA 3: GESTIÓN DE TAREAS MAESTRAS (MÓDULO B)
           ==================================================================== */}
        {currentUser.role === 'ADMIN' && activeTab === 'tasks_master' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  Catálogo de Tareas Operativas
                </h1>
                <p className="text-sm text-slate-500">
                  Configura las tareas recurrentes (diarias, semanales, quincenales o anuales) y los turnos responsables.
                </p>
              </div>
              <button
                onClick={() =>
                  setEditingTemplate({
                    title: '',
                    description: '',
                    category: 'Operativa General',
                    frequency: 'DAILY',
                    scheduleConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
                    shiftIds: ['shift-morning'],
                    deadlineTime: '14:00',
                    estimatedMinutes: 20,
                    priority: 'MEDIUM',
                    assignedRole: 'RECEPTIONIST',
                    instructions: '',
                    requiresAdminReview: false,
                    active: true
                  })
                }
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm inline-flex items-center gap-2 self-start cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Nueva Tarea Maestra
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                    tpl.active ? 'border-slate-200' : 'border-slate-200 opacity-60 bg-slate-50'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-900 text-white">
                          {getFrequencyLabel(tpl.frequency)}
                        </span>
                        {getPriorityBadge(tpl.priority)}
                        {!tpl.active && (
                          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-100 text-rose-700">
                            Desactivada
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500 font-medium">
                        Límite: {tpl.deadlineTime || 'Sin límite'}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900">{tpl.title}</h3>
                    <p className="text-sm text-slate-600">{tpl.description}</p>

                    <div className="pt-2 flex flex-wrap gap-1.5">
                      {tpl.shiftIds.map((sid) => {
                        const s = shifts.find((sh) => sh.id === sid);
                        return (
                          <span
                            key={sid}
                            className="text-xs px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-medium"
                          >
                            {s ? s.name : sid}
                          </span>
                        );
                      })}
                      {tpl.requiresAdminReview && (
                        <span className="text-xs px-2 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200 font-medium">
                          Validación Dirección
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-400">Categoría: {tpl.category}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setEditingTemplate({ ...tpl })}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" /> Editar
                      </button>
                      <button
                        onClick={() => {
                          setTemplates((prev) =>
                            prev.map((item) =>
                              item.id === tpl.id ? { ...item, active: !item.active } : item
                            )
                          );
                          addAuditLog(
                            'TEMPLATE_TOGGLED',
                            tpl.title,
                            `Tarea ${!tpl.active ? 'activada' : 'desactivada'}.`
                          );
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          tpl.active
                            ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {tpl.active ? 'Desactivar' : 'Activar'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ====================================================================
            VISTA 4: GESTIÓN DE TURNOS Y HORARIOS (MÓDULO A - TURNOS)
           ==================================================================== */}
        {currentUser.role === 'ADMIN' && activeTab === 'shifts_admin' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  Configuración de Turnos y Cuadrante Activo
                </h1>
                <p className="text-sm text-slate-500">
                  Define horarios flexibles, turnos nocturnos que atraviesan la medianoche y personal asignado.
                </p>
              </div>
              <button
                onClick={() =>
                  setEditingShift({
                    name: '',
                    code: 'E',
                    startTime: '09:00',
                    endTime: '17:00',
                    assignedUserIds: [],
                    color: 'emerald'
                  })
                }
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm inline-flex items-center gap-2 self-start cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Crear Nuevo Turno
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {shifts.map((shift) => {
                const dur = calculateShiftDuration(shift.startTime, shift.endTime);
                return (
                  <div
                    key={shift.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-lg text-slate-900">{shift.name}</span>
                        {shift.crossesMidnight && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
                            Cruza medianoche
                          </span>
                        )}
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="text-xs text-slate-500">Horario</div>
                          <div className="font-bold text-slate-900">
                            {shift.startTime} — {shift.endTime}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-slate-500">Duración</div>
                          <div className="font-bold text-slate-900">{dur.formatted}</div>
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-semibold text-slate-500 mb-1.5">
                          Recepcionistas asignados:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {shift.assignedUserIds.length === 0 ? (
                            <span className="text-xs text-slate-400">Sin asignar</span>
                          ) : (
                            shift.assignedUserIds.map((uid) => {
                              const u = users.find((usr) => usr.id === uid);
                              return (
                                <span
                                  key={uid}
                                  className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-900 border border-sky-200 text-xs font-medium"
                                >
                                  {u ? u.name : uid}
                                </span>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => setEditingShift({ ...shift })}
                      className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                    >
                      Configurar Horario y Equipo
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ====================================================================
            VISTA 5: GESTIÓN DE USUARIOS Y PERMISOS (MÓDULO A - USUARIOS)
           ==================================================================== */}
        {currentUser.role === 'ADMIN' && activeTab === 'users_admin' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  Gestión de Usuarios y Permisos
                </h1>
                <p className="text-sm text-slate-500">
                  Administra cuentas de dirección y recepción, roles de acceso y estado operativo.
                </p>
              </div>
              <button
                onClick={() =>
                  setEditingUser({
                    name: '',
                    email: '',
                    role: 'RECEPTIONIST',
                    department: 'Recepción',
                    active: true
                  })
                }
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm inline-flex items-center gap-2 self-start cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Alta de Usuario
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs uppercase">
                    <tr>
                      <th className="p-4">Empleado</th>
                      <th className="p-4">Rol y Permisos</th>
                      <th className="p-4">Departamento</th>
                      <th className="p-4">Estado</th>
                      <th className="p-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-slate-800 text-white font-bold flex items-center justify-center text-xs">
                              {u.avatar}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900">{u.name}</div>
                              <div className="text-xs text-slate-500">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                              u.role === 'ADMIN'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-sky-100 text-sky-900'
                            }`}
                          >
                            {u.role === 'ADMIN' ? 'Dirección / Admin' : 'Recepcionista'}
                          </span>
                        </td>
                        <td className="p-4 text-slate-600">{u.department}</td>
                        <td className="p-4">
                          {u.active ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Activa
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full">
                              Desactivada
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right space-x-2">
                          <button
                            onClick={() => setEditingUser({ ...u })}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => {
                              addAuditLog('CREDENTIALS_RESET', u.name, 'Enlace de restablecimiento de credenciales enviado.');
                              showToast(`Credenciales restablecidas para ${u.name}.`, 'info');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer"
                          >
                            Reset Clave
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            VISTA 6: INFORMES Y CIERRES DE TURNO (MÓDULO F)
           ==================================================================== */}
        {currentUser.role === 'ADMIN' && activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  Informes de Cierre de Turno y Estadísticas
                </h1>
                <p className="text-sm text-slate-500">
                  Actas inmutables generadas al finalizar cada jornada operativa.
                </p>
              </div>
              <button
                onClick={handleExportCSV}
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold inline-flex items-center gap-2 self-start cursor-pointer"
              >
                <Download className="w-4 h-4" /> Exportar Excel (.CSV)
              </button>
            </div>

            {/* Filtros */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Filter className="w-4 h-4" /> Filtros:
              </div>
              <select
                value={reportFilterEmployee}
                onChange={(e) => setReportFilterEmployee(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-slate-50"
              >
                <option value="ALL">Todos los empleados</option>
                {users
                  .filter((u) => u.role === 'RECEPTIONIST')
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
              </select>

              <select
                value={reportFilterShift}
                onChange={(e) => setReportFilterShift(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-slate-50"
              >
                <option value="ALL">Todos los turnos</option>
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Tabla de Informes */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs uppercase">
                    <tr>
                      <th className="p-4">Fecha / Hora Cierre</th>
                      <th className="p-4">Turno</th>
                      <th className="p-4">Recepcionista</th>
                      <th className="p-4">Completadas</th>
                      <th className="p-4">Transferidas</th>
                      <th className="p-4">Cumplimiento</th>
                      <th className="p-4 text-right">Acta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shiftReports
                      .filter(
                        (r) =>
                          (reportFilterEmployee === 'ALL' || r.userId === reportFilterEmployee) &&
                          (reportFilterShift === 'ALL' || r.shiftId === reportFilterShift)
                      )
                      .map((rep) => (
                        <tr key={rep.id} className="hover:bg-slate-50">
                          <td className="p-4 font-medium text-slate-900">{rep.closedAt}</td>
                          <td className="p-4">{rep.shiftName}</td>
                          <td className="p-4 font-medium">{rep.userName}</td>
                          <td className="p-4 text-emerald-700 font-bold">
                            {rep.completedCount} / {rep.totalTasks}
                          </td>
                          <td className="p-4 text-amber-700 font-bold">
                            {rep.pendingTransferredCount}
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                rep.complianceRate >= 80
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {rep.complianceRate}%
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => setViewingReportModal(rep)}
                              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" /> Abrir Informe
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            VISTA 7: AUDITORÍA Y TRAZABILIDAD (MÓDULO G)
           ==================================================================== */}
        {currentUser.role === 'ADMIN' && activeTab === 'audit' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Registro de Auditoría e Historial Inmutable
              </h1>
              <p className="text-sm text-slate-500">
                Trazabilidad completa de inicios de turno, cambios de estado, transferencias y modificaciones administrativas.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {log.action}
                      </span>
                      <span className="font-bold text-sm text-slate-900">{log.entity}</span>
                    </div>
                    <p className="text-sm text-slate-600">{log.details}</p>
                  </div>
                  <div className="text-xs text-slate-500 sm:text-right shrink-0">
                    <div className="font-semibold text-slate-700">{log.userName}</div>
                    <div>{log.timestamp}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* ======================================================================
          MODALES OPERATIVOS Y ADMINISTRATIVOS
         ====================================================================== */}

      {/* MODAL 1: GESTIÓN DE TAREA INDIVIDUAL (COMENTARIOS Y BLOQUEO) */}
      {selectedTaskModal && (
        <TaskDetailModal
          task={selectedTaskModal}
          onClose={() => setSelectedTaskModal(null)}
          onUpdateStatus={(newStatus, comment, reason) => {
            handleUpdateTaskStatus(selectedTaskModal.id, newStatus, comment, reason);
            setSelectedTaskModal(null);
          }}
        />
      )}

      {/* MODAL 2: ASISTENTE OBLIGATORIO DE CIERRE DE TURNO (MÓDULO E) */}
      {isClosingShiftModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Cierre Obligatorio de Turno y Relevo</h2>
                <p className="text-xs text-slate-400">
                  {activeShiftSession?.shiftName} • Las tareas no completadas se transferirán automáticamente al siguiente turno.
                </p>
              </div>
              <button
                onClick={() => setIsClosingShiftModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Resumen numérico */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-xs text-emerald-700 font-semibold">Completadas</div>
                  <div className="text-xl font-bold text-emerald-900">
                    {
                      myShiftTasks.filter(
                        (t) => t.status === 'COMPLETED' || t.status === 'PENDING_REVIEW'
                      ).length
                    }
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-xs text-amber-700 font-semibold">A Transferir</div>
                  <div className="text-xl font-bold text-amber-900">
                    {
                      myShiftTasks.filter(
                        (t) => t.status !== 'COMPLETED' && t.status !== 'PENDING_REVIEW'
                      ).length
                    }
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-100 border border-slate-200">
                  <div className="text-xs text-slate-600 font-semibold">Total Turno</div>
                  <div className="text-xl font-bold text-slate-900">{myShiftTasks.length}</div>
                </div>
              </div>

              {/* Justificación obligatoria de tareas pendientes */}
              {myShiftTasks.filter(
                (t) => t.status !== 'COMPLETED' && t.status !== 'PENDING_REVIEW'
              ).length > 0 ? (
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
                    <strong>Regla de Continuidad Operativa:</strong> Debes justificar cada tarea pendiente antes de confirmar el cierre.
                  </div>

                  {myShiftTasks
                    .filter((t) => t.status !== 'COMPLETED' && t.status !== 'PENDING_REVIEW')
                    .map((task) => (
                      <div
                        key={task.id}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3"
                      >
                        <div className="font-bold text-sm text-slate-900">{task.title}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Motivo de no finalización *
                            </label>
                            <select
                              value={closeShiftJustifications[task.id]?.reason || ''}
                              onChange={(e) =>
                                setCloseShiftJustifications((prev) => ({
                                  ...prev,
                                  [task.id]: {
                                    ...prev[task.id],
                                    reason: e.target.value
                                  }
                                }))
                              }
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium"
                            >
                              {PENDING_REASONS.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Nota explicativa para el siguiente turno
                            </label>
                            <input
                              type="text"
                              placeholder="Ej: Llamar a partir de las 16:00h..."
                              value={closeShiftJustifications[task.id]?.note || ''}
                              onChange={(e) =>
                                setCloseShiftJustifications((prev) => ({
                                  ...prev,
                                  [task.id]: {
                                    ...prev[task.id],
                                    note: e.target.value
                                  }
                                }))
                              }
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 font-medium text-center">
                  ¡Excelente trabajo! Todas las tareas del turno han sido completadas.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Observaciones generales del relevo (Novedades de recepción)
                </label>
                <textarea
                  rows={2}
                  value={closeShiftGeneralNotes}
                  onChange={(e) => setCloseShiftGeneralNotes(e.target.value)}
                  placeholder="Incidencias de clientes, llaves pendientes, avisos importantes..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="p-5 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
              <button
                onClick={() => setIsClosingShiftModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmCloseShift}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4 text-amber-400" />
                Confirmar Cierre y Generar Acta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: VISOR DE ACTA / INFORME INMUTABLE DE CIERRE DE TURNO */}
      {viewingReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-bold">
                    ACTA INMUTABLE
                  </span>
                  <h2 className="text-lg font-bold">Informe de Cierre de Turno</h2>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  ID: {viewingReportModal.id} • Cerrado: {viewingReportModal.closedAt}
                </p>
              </div>
              <button
                onClick={() => setViewingReportModal(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Turno</span>
                  <strong className="text-slate-900 text-sm">{viewingReportModal.shiftName}</strong>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Recepcionista</span>
                  <strong className="text-slate-900 text-sm">{viewingReportModal.userName}</strong>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-emerald-700 block">Cumplimiento</span>
                  <strong className="text-emerald-900 text-sm">
                    {viewingReportModal.complianceRate}% ({viewingReportModal.completedCount}/
                    {viewingReportModal.totalTasks})
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <span className="text-amber-700 block">Transferidas</span>
                  <strong className="text-amber-900 text-sm">
                    {viewingReportModal.pendingTransferredCount} tareas
                  </strong>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase text-slate-500 mb-2">
                  Desglose de Tareas al Cierre
                </h3>
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {viewingReportModal.taskSnapshots.map((snap, idx) => (
                    <div key={idx} className="p-3 flex items-start justify-between gap-3 text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{snap.title}</div>
                        <div className="text-slate-500">Procedencia: {snap.origin}</div>
                        {snap.reason && (
                          <div className="text-amber-800 font-medium mt-1">
                            Motivo traspaso: {snap.reason} {snap.note ? `— "${snap.note}"` : ''}
                          </div>
                        )}
                      </div>
                      {getStatusBadge(snap.status)}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <strong className="text-slate-800 block mb-1">Observaciones Generales:</strong>
                <p className="text-slate-600">{viewingReportModal.generalNotes}</p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setViewingReportModal(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
              >
                Cerrar Visor
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: TRAZABILIDAD COMPLETA DE UNA TAREA (MÓDULO G) */}
      {viewingTaskHistoryModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">Historial de Trazabilidad de Tarea</h2>
                <p className="text-xs text-slate-400">{viewingTaskHistoryModal.title}</p>
              </div>
              <button
                onClick={() => setViewingTaskHistoryModal(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div>
                  <strong>Fecha original de asignación:</strong> {viewingTaskHistoryModal.originalDate}
                </div>
                <div>
                  <strong>Turno de origen:</strong> {viewingTaskHistoryModal.originShiftName}
                </div>
                <div>
                  <strong>Responsable inicial:</strong> {viewingTaskHistoryModal.originUserName}
                </div>
                <div>
                  <strong>Total de transferencias entre turnos:</strong>{' '}
                  {viewingTaskHistoryModal.transferCount}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase text-slate-500">
                  Línea Temporal de Eventos y Relevos
                </h3>
                {viewingTaskHistoryModal.comments.length === 0 ? (
                  <p className="text-xs text-slate-500">Sin eventos registrados aún.</p>
                ) : (
                  viewingTaskHistoryModal.comments.map((c) => (
                    <div key={c.id} className="p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                      <div className="flex justify-between font-bold text-slate-800">
                        <span>
                          {c.userName} ({c.shiftName})
                        </span>
                        <span className="text-slate-400 font-normal">{c.timestamp}</span>
                      </div>
                      <p className="text-slate-600">{c.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: CREAR / EDITAR TAREA MAESTRA (DIRECCIÓN) */}
      {editingTemplate && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveTemplate}
            className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8"
          >
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <h2 className="text-base font-bold">
                {editingTemplate.id ? 'Editar Tarea Maestra' : 'Nueva Tarea Maestra'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingTemplate(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombre de la tarea *</label>
                <input
                  required
                  type="text"
                  value={editingTemplate.title}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Descripción e instrucciones</label>
                <textarea
                  rows={2}
                  value={editingTemplate.description}
                  onChange={(e) =>
                    setEditingTemplate({ ...editingTemplate, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Frecuencia</label>
                  <select
                    value={editingTemplate.frequency}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, frequency: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    <option value="DAILY">Diaria</option>
                    <option value="WEEKLY">Semanal</option>
                    <option value="BIWEEKLY">Quincenal (cada 14 días reales)</option>
                    <option value="ANNUAL">Anual (fecha exacta)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Prioridad</label>
                  <select
                    value={editingTemplate.priority}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, priority: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    <option value="LOW">Baja</option>
                    <option value="MEDIUM">Media</option>
                    <option value="HIGH">Alta</option>
                    <option value="URGENT">Urgente</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Categoría</label>
                  <input
                    type="text"
                    value={editingTemplate.category}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, category: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hora Límite</label>
                  <input
                    type="time"
                    value={editingTemplate.deadlineTime}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, deadlineTime: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Turnos en los que debe ejecutarse
                </label>
                <div className="flex flex-wrap gap-2">
                  {shifts.map((s) => {
                    const checked = editingTemplate.shiftIds.includes(s.id);
                    return (
                      <button
                        type="button"
                        key={s.id}
                        onClick={() => {
                          const next = checked
                            ? editingTemplate.shiftIds.filter((id) => id !== s.id)
                            : [...editingTemplate.shiftIds, s.id];
                          setEditingTemplate({ ...editingTemplate, shiftIds: next });
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          checked
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-300'
                        }`}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={editingTemplate.requiresAdminReview}
                  onChange={(e) =>
                    setEditingTemplate({
                      ...editingTemplate,
                      requiresAdminReview: e.target.checked
                    })
                  }
                />
                Requiere validación final de Dirección (estado "Pendiente de revisión")
              </label>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTemplate(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Guardar Tarea
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 6: CREAR / EDITAR TURNO (DIRECCIÓN) */}
      {editingShift && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveShift}
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <h2 className="text-base font-bold">Configurar Turno Operativo</h2>
              <button type="button" onClick={() => setEditingShift(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombre del Turno *</label>
                <input
                  required
                  type="text"
                  value={editingShift.name}
                  onChange={(e) => setEditingShift({ ...editingShift, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hora Inicio</label>
                  <input
                    required
                    type="time"
                    value={editingShift.startTime}
                    onChange={(e) => setEditingShift({ ...editingShift, startTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hora Fin</label>
                  <input
                    required
                    type="time"
                    value={editingShift.endTime}
                    onChange={(e) => setEditingShift({ ...editingShift, endTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                Duración calculada:{' '}
                <strong>
                  {calculateShiftDuration(editingShift.startTime, editingShift.endTime).formatted}
                </strong>
                {calculateShiftDuration(editingShift.startTime, editingShift.endTime).crossesMidnight && (
                  <span className="ml-2 text-indigo-700 font-bold">(Cruza medianoche +1 día)</span>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Asignar Empleados
                </label>
                <div className="space-y-1.5">
                  {users
                    .filter((u) => u.role === 'RECEPTIONIST')
                    .map((emp) => {
                      const assigned = editingShift.assignedUserIds.includes(emp.id);
                      return (
                        <label key={emp.id} className="flex items-center gap-2 text-xs">
                          <input
                            type="checkbox"
                            checked={assigned}
                            onChange={() => {
                              const next = assigned
                                ? editingShift.assignedUserIds.filter((id) => id !== emp.id)
                                : [...editingShift.assignedUserIds, emp.id];
                              setEditingShift({ ...editingShift, assignedUserIds: next });
                            }}
                          />
                          {emp.name}
                        </label>
                      );
                    })}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingShift(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Guardar Turno
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 7: CREAR / EDITAR USUARIO (DIRECCIÓN) */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveUser}
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <h2 className="text-base font-bold">
                {editingUser.id ? 'Editar Usuario' : 'Nuevo Empleado'}
              </h2>
              <button type="button" onClick={() => setEditingUser(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombre completo *</label>
                <input
                  required
                  type="text"
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Correo corporativo *</label>
                <input
                  required
                  type="email"
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Rol</label>
                  <select
                    value={editingUser.role}
                    onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    <option value="RECEPTIONIST">Recepcionista</option>
                    <option value="ADMIN">Dirección / Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Departamento</label>
                  <input
                    type="text"
                    value={editingUser.department}
                    onChange={(e) => setEditingUser({ ...editingUser, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={editingUser.active}
                  onChange={(e) => setEditingUser({ ...editingUser, active: e.target.checked })}
                />
                Cuenta activa (permitir inicio de sesión)
              </label>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Guardar Usuario
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// Subcomponente Modal para gestión detallada de una tarea por el recepcionista
function TaskDetailModal({ task, onClose, onUpdateStatus }) {
  const [status, setStatus] = useState(task.status);
  const [comment, setComment] = useState('');
  const [blockReason, setBlockReason] = useState('Dependencia de terceros');

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">Gestión y Bitácora de Tarea</h2>
            <p className="text-xs text-slate-400">{task.category}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div>
            <h3 className="font-bold text-slate-900 text-base">{task.title}</h3>
            <p className="text-sm text-slate-600 mt-1">{task.description}</p>
            {task.instructions && (
              <div className="mt-2 p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
                <strong>Instrucciones operativas:</strong> {task.instructions}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Cambiar Estado</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
              >
                <option value="PENDING">Pendiente</option>
                <option value="IN_PROGRESS">En curso</option>
                <option value="COMPLETED">Completada</option>
                <option value="BLOCKED">Bloqueada (Incidencia)</option>
              </select>
            </div>

            {status === 'BLOCKED' && (
              <div>
                <label className="block text-xs font-bold text-rose-700 mb-1">Motivo de bloqueo</label>
                <select
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-rose-300 bg-rose-50 text-sm"
                >
                  {PENDING_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Añadir observación o nota de relevo
            </label>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Escribe detalles útiles para tus compañeros o dirección..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          {/* Historial de comentarios previos */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-500 uppercase">
              Historial de notas ({task.comments.length})
            </div>
            {task.comments.length === 0 ? (
              <p className="text-xs text-slate-400">No hay notas previas en esta tarea.</p>
            ) : (
              task.comments.map((c) => (
                <div key={c.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex justify-between font-bold text-slate-700">
                    <span>
                      {c.userName} ({c.shiftName})
                    </span>
                    <span className="text-slate-400 font-normal">{c.timestamp}</span>
                  </div>
                  <p className="text-slate-600 mt-0.5">{c.text}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold"
          >
            Cancelar
          </button>
          <button
            onClick={() =>
              onUpdateStatus(status, comment, status === 'BLOCKED' ? blockReason : '')
            }
            className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
          >
            Guardar Cambios
          </button>
        </div>
      </div>
    </div>
  );
}
