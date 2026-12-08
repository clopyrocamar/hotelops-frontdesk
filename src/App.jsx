import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  CheckCircle2, Clock, AlertTriangle, ArrowRightLeft, Lock, ShieldCheck,
  Users, Calendar, ClipboardList, BarChart3, History, LogOut, Play,
  CheckSquare, Plus, Search, Filter, Download, Eye, Edit, Trash2,
  Power, KeyRound, ChevronRight, AlertCircle, FileText, Building2,
  UserCheck, RefreshCw, X, Check, Info, Sparkles, ArrowUpRight, Layers,
  Database, Cloud, CloudOff, LogIn
} from 'lucide-react';

// ============================================================================
// 0. CONFIGURACIÓN DE CONEXIÓN A BASE DE DATOS REAL (SUPABASE)
// ============================================================================
// Lee automáticamente tus variables de entorno de Vercel / Vite (.env)
const SUPABASE_URL = import.meta?.env?.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta?.env?.VITE_SUPABASE_ANON_KEY || '';
const isCloudConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const supabase = isCloudConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// ============================================================================
// 1. ARQUITECTURA, MODELO DE DATOS INICIAL Y MOTOR DE REGLAS DE NEGOCIO
// ============================================================================

const INITIAL_TENANT = {
  id: '11111111-1111-1111-1111-111111111111',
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
  // Estado de Autenticación Cloud (Supabase) y Sesión
  const [authSession, setAuthSession] = useState(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [currentUser, setCurrentUser] = useState(INITIAL_USERS[1]); // Modo demo fallback
  const [activeTab, setActiveTab] = useState('workbench');
  const [operationalDate, setOperationalDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Estado operativo (Sincronizado con Supabase cuando está configurado)
  const [tenantName, setTenantName] = useState(INITIAL_TENANT.name);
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

  // ============================================================================
  // EFECTO DE INICIALIZACIÓN Y SINCRONIZACIÓN CON SUPABASE
  // ============================================================================
  useEffect(() => {
    if (!isCloudConfigured || !supabase) return;

    // 1. Comprobar sesión activa
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthSession(session);
      if (session?.user) {
        loadCloudData(session.user);
      }
    });

    // 2. Escuchar cambios de autenticación
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthSession(session);
      if (session?.user) {
        loadCloudData(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Cargar todas las tablas del hotel desde PostgreSQL (Supabase)
  const loadCloudData = async (authUser) => {
    if (!supabase) return;
    setIsSyncing(true);
    try {
      // Perfil del empleado autenticado
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*, tenants(name)')
        .eq('id', authUser.id)
        .single();

      if (profileData) {
        const mappedUser = {
          id: profileData.id,
          tenantId: profileData.tenant_id,
          name: profileData.full_name,
          email: authUser.email,
          role: profileData.role,
          active: profileData.active,
          avatar: profileData.full_name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2),
          department: profileData.department || 'Recepción'
        };
        setCurrentUser(mappedUser);
        if (profileData.tenants?.name) setTenantName(profileData.tenants.name);
        setActiveTab(mappedUser.role === 'ADMIN' ? 'admin_dashboard' : 'workbench');
      }

      // Cargar listas operativas
      const [
        { data: dbUsers },
        { data: dbShifts },
        { data: dbTemplates },
        { data: dbInstances },
        { data: dbReports },
        { data: dbLogs }
      ] = await Promise.all([
        supabase.from('profiles').select('*'),
        supabase.from('shifts').select('*'),
        supabase.from('task_templates').select('*'),
        supabase.from('task_instances').select('*'),
        supabase.from('shift_reports').select('*').order('closed_at', { ascending: false }),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100)
      ]);

      if (dbUsers?.length) {
        setUsers(
          dbUsers.map((u) => ({
            id: u.id,
            tenantId: u.tenant_id,
            name: u.full_name,
            email: u.email || '',
            role: u.role,
            active: u.active,
            avatar: u.full_name.slice(0, 2).toUpperCase(),
            department: u.department || 'Recepción'
          }))
        );
      }

      if (dbShifts?.length) {
        setShifts(
          dbShifts.map((s) => ({
            id: s.id,
            tenantId: s.tenant_id,
            name: s.name,
            code: s.name.charAt(0).toUpperCase(),
            startTime: s.start_time.slice(0, 5),
            endTime: s.end_time.slice(0, 5),
            crossesMidnight: s.crosses_midnight,
            assignedUserIds: s.assigned_user_ids || []
          }))
        );
        setSelectedShiftToStart(dbShifts[0].id);
      }

      if (dbTemplates?.length) {
        setTemplates(
          dbTemplates.map((t) => ({
            id: t.id,
            tenantId: t.tenant_id,
            title: t.title,
            description: t.description || '',
            category: t.category || 'Operativa',
            frequency: t.frequency,
            scheduleConfig: t.schedule_config || {},
            shiftIds: t.shift_ids || [],
            deadlineTime: t.deadline_time ? t.deadline_time.slice(0, 5) : '',
            priority: t.priority || 'MEDIUM',
            requiresAdminReview: t.requires_admin_review,
            instructions: t.instructions || '',
            active: t.active
          }))
        );
      }

      if (dbInstances) {
        setTaskInstances(
          dbInstances.map((i) => ({
            id: i.id,
            templateId: i.template_id,
            tenantId: i.tenant_id,
            title: i.title,
            description: i.description || '',
            category: i.category || 'Operativa',
            frequency: i.frequency || 'DAILY',
            priority: i.priority || 'MEDIUM',
            deadlineTime: i.deadline_time ? i.deadline_time.slice(0, 5) : '',
            requiresAdminReview: i.requires_admin_review || false,
            originalDate: i.original_date,
            originShiftId: i.origin_shift_id,
            originShiftName: i.origin_shift_name || 'Turno Anterior',
            originUserId: i.origin_user_id,
            originUserName: i.origin_user_name || 'Recepción',
            currentShiftId: i.current_shift_id,
            currentUserId: i.current_user_id,
            transferCount: i.transfer_count || 0,
            status: i.status,
            lastTransferReason: i.last_transfer_reason,
            comments: i.comments || [],
            completedAt: i.completed_at,
            completedBy: i.completed_by
          }))
        );
      }

      if (dbReports) {
        setShiftReports(
          dbReports.map((r) => ({
            id: r.id,
            date: r.shift_date,
            shiftId: r.shift_id,
            shiftName: r.shift_name || 'Turno',
            userId: r.user_id,
            userName: r.user_name || 'Empleado',
            startedAt: r.started_at,
            closedAt: r.closed_at,
            totalTasks: r.total_tasks,
            completedCount: r.completed_count,
            pendingTransferredCount: r.pending_transferred_count,
            blockedCount: r.blocked_count || 0,
            inheritedCount: r.inherited_count || 0,
            complianceRate: r.compliance_rate,
            generalNotes: r.general_notes,
            taskSnapshots: r.task_snapshots || []
          }))
        );
      }

      if (dbLogs) {
        setAuditLogs(
          dbLogs.map((l) => ({
            id: l.id,
            timestamp: new Date(l.created_at).toLocaleString('es-ES'),
            userId: l.user_id,
            userName: l.user_name || 'Sistema',
            action: l.action,
            entity: l.entity,
            details: l.details
          }))
        );
      }
    } catch (err) {
      console.error('Error cargando datos de Supabase:', err);
      showToast('Error al sincronizar con la nube.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  // Inicio de sesión real con correo y contraseña (Supabase Auth)
  const handleCloudLogin = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: authEmail,
      password: authPassword
    });
    setAuthLoading(false);
    if (error) {
      showToast('Credenciales incorrectas o usuario no autorizado.', 'error');
    } else {
      showToast('Sesión iniciada correctamente.', 'success');
    }
  };

  const handleCloudLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setAuthSession(null);
    setActiveShiftSession(null);
  };

  const addAuditLog = async (action, entity, details, userOverride = null) => {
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

    if (isCloudConfigured && supabase && authSession) {
      await supabase.from('audit_logs').insert({
        tenant_id: actor.tenantId || INITIAL_TENANT.id,
        user_id: actor.id,
        user_name: actor.name,
        action,
        entity,
        details
      });
    }
  };

  const handleStartShift = async () => {
    const shiftObj = shifts.find((s) => s.id === selectedShiftToStart);
    if (!shiftObj) return;

    const now = new Date();
    const startTimeStr = `${operationalDate} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    // 1. Identificar tareas pendientes heredadas de turnos anteriores (SIN DUPLICAR - Regla 5)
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
          id: crypto.randomUUID(),
          templateId: tpl.id,
          tenantId: currentUser.tenantId || INITIAL_TENANT.id,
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

    // Persistir en Supabase si está conectado
    if (isCloudConfigured && supabase && authSession) {
      if (newlyGenerated.length > 0) {
        await supabase.from('task_instances').insert(
          newlyGenerated.map((n) => ({
            id: n.id,
            template_id: n.templateId,
            tenant_id: n.tenantId,
            title: n.title,
            description: n.description,
            category: n.category,
            frequency: n.frequency,
            priority: n.priority,
            deadline_time: n.deadlineTime || null,
            requires_admin_review: n.requiresAdminReview,
            original_date: n.originalDate,
            origin_shift_id: n.originShiftId,
            origin_shift_name: n.originShiftName,
            origin_user_id: n.originUserId,
            origin_user_name: n.originUserName,
            current_shift_id: n.currentShiftId,
            current_user_id: n.currentUserId,
            transfer_count: 0,
            status: 'PENDING',
            comments: []
          }))
        );
      }

      // Actualizar asignación actual de las heredadas en nube
      const inheritedIds = updatedInstances
        .filter((i) => i.status !== 'COMPLETED')
        .map((i) => i.id);
      if (inheritedIds.length > 0) {
        await supabase
          .from('task_instances')
          .update({ current_shift_id: shiftObj.id, current_user_id: currentUser.id })
          .in('id', inheritedIds);
      }
    }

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
  const handleUpdateTaskStatus = async (taskId, newStatus, commentText = '', blockReason = '') => {
    const now = new Date();
    const timeStr = `${operationalDate} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    let updatedTaskRecord = null;

    setTaskInstances((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;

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

        updatedTaskRecord = {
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

        return updatedTaskRecord;
      })
    );

    if (isCloudConfigured && supabase && authSession && updatedTaskRecord) {
      await supabase
        .from('task_instances')
        .update({
          status: updatedTaskRecord.status,
          comments: updatedTaskRecord.comments,
          completed_at: updatedTaskRecord.completedAt ? new Date().toISOString() : null,
          completed_by: updatedTaskRecord.completedBy
        })
        .eq('id', taskId);
    }

    showToast('Estado de tarea actualizado y registrado en historial.', 'success');
  };

  const handleConfirmCloseShift = async () => {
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

    const currentShiftIndex = shifts.findIndex((s) => s.id === activeShiftSession.shiftId);
    const nextShift = shifts[(currentShiftIndex + 1) % shifts.length];

    const transferredUpdates = [];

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

        const updatedObj = {
          ...task,
          currentShiftId: nextShift.id,
          currentUserId: null,
          transferCount: task.transferCount + 1,
          lastTransferReason: just.reason,
          status: task.status === 'BLOCKED' ? 'BLOCKED' : 'PENDING',
          comments: updatedComments
        };
        transferredUpdates.push(updatedObj);
        return updatedObj;
      })
    );

    // Persistir traspasos en Supabase
    if (isCloudConfigured && supabase && authSession) {
      for (const tr of transferredUpdates) {
        await supabase
          .from('task_instances')
          .update({
            current_shift_id: tr.currentShiftId,
            current_user_id: null,
            transfer_count: tr.transferCount,
            last_transfer_reason: tr.lastTransferReason,
            status: tr.status,
            comments: tr.comments
          })
          .eq('id', tr.id);
      }
    }

    // Generar Informe Inmutable de Cierre de Turno (Regla 8)
    const completedCount = myShiftTasks.filter(
      (t) => t.status === 'COMPLETED' || t.status === 'PENDING_REVIEW'
    ).length;
    const blockedCount = myShiftTasks.filter((t) => t.status === 'BLOCKED').length;
    const inheritedCount = myShiftTasks.filter((t) => t.transferCount > 0).length;
    const totalTasks = myShiftTasks.length;
    const complianceRate = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 100;

    const newReport = {
      id: crypto.randomUUID(),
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

    if (isCloudConfigured && supabase && authSession) {
      await supabase.from('shift_reports').insert({
        id: newReport.id,
        tenant_id: currentUser.tenantId || INITIAL_TENANT.id,
        shift_date: newReport.date,
        shift_id: newReport.shiftId,
        shift_name: newReport.shiftName,
        user_id: newReport.userId,
        user_name: newReport.userName,
        started_at: new Date().toISOString(),
        closed_at: new Date().toISOString(),
        total_tasks: newReport.totalTasks,
        completed_count: newReport.completedCount,
        pending_transferred_count: newReport.pendingTransferredCount,
        blocked_count: newReport.blockedCount,
        inherited_count: newReport.inheritedCount,
        compliance_rate: newReport.complianceRate,
        general_notes: newReport.generalNotes,
        task_snapshots: newReport.taskSnapshots
      });
    }

    addAuditLog(
      'SHIFT_CLOSED',
      `${activeShiftSession.shiftName} (${activeShiftSession.date})`,
      `Cierre confirmado. Completadas: ${completedCount}/${totalTasks} (${complianceRate}%). Transferidas: ${uncompleted.length} hacia ${nextShift.name}.`
    );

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

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    if (!editingTemplate.title.trim()) return;

    if (editingTemplate.id) {
      setTemplates((prev) =>
        prev.map((t) => (t.id === editingTemplate.id ? editingTemplate : t))
      );
      if (isCloudConfigured && supabase && authSession) {
        await supabase
          .from('task_templates')
          .update({
            title: editingTemplate.title,
            description: editingTemplate.description,
            category: editingTemplate.category,
            frequency: editingTemplate.frequency,
            schedule_config: editingTemplate.scheduleConfig,
            shift_ids: editingTemplate.shiftIds,
            deadline_time: editingTemplate.deadlineTime || null,
            priority: editingTemplate.priority,
            requires_admin_review: editingTemplate.requiresAdminReview,
            active: editingTemplate.active
          })
          .eq('id', editingTemplate.id);
      }
      addAuditLog('TEMPLATE_UPDATED', editingTemplate.title, 'Tarea maestra modificada por Dirección.');
      showToast('Tarea maestra actualizada.', 'success');
    } else {
      const created = {
        ...editingTemplate,
        id: crypto.randomUUID(),
        tenantId: currentUser.tenantId || INITIAL_TENANT.id
      };
      setTemplates((prev) => [created, ...prev]);
      if (isCloudConfigured && supabase && authSession) {
        await supabase.from('task_templates').insert({
          id: created.id,
          tenant_id: created.tenantId,
          title: created.title,
          description: created.description,
          category: created.category,
          frequency: created.frequency,
          schedule_config: created.scheduleConfig,
          shift_ids: created.shiftIds,
          deadline_time: created.deadlineTime || null,
          priority: created.priority,
          requires_admin_review: created.requiresAdminReview,
          active: created.active
        });
      }
      addAuditLog('TEMPLATE_CREATED', created.title, `Nueva tarea ${created.frequency} creada por Dirección.`);
      showToast('Nueva tarea maestra creada.', 'success');
    }
    setEditingTemplate(null);
  };

  const handleSaveShift = async (e) => {
    e.preventDefault();
    const dur = calculateShiftDuration(editingShift.startTime, editingShift.endTime);
    const shiftPayload = {
      ...editingShift,
      crossesMidnight: dur.crossesMidnight
    };

    if (shiftPayload.id) {
      setShifts((prev) => prev.map((s) => (s.id === shiftPayload.id ? shiftPayload : s)));
      if (isCloudConfigured && supabase && authSession) {
        await supabase
          .from('shifts')
          .update({
            name: shiftPayload.name,
            start_time: shiftPayload.startTime,
            end_time: shiftPayload.endTime,
            crosses_midnight: shiftPayload.crossesMidnight,
            assigned_user_ids: shiftPayload.assignedUserIds
          })
          .eq('id', shiftPayload.id);
      }
      addAuditLog('SHIFT_CONFIG_UPDATED', shiftPayload.name, `Horario actualizado: ${shiftPayload.startTime} - ${shiftPayload.endTime}`);
      showToast('Configuración de turno actualizada.', 'success');
    } else {
      const created = {
        ...shiftPayload,
        id: crypto.randomUUID(),
        tenantId: currentUser.tenantId || INITIAL_TENANT.id
      };
      setShifts((prev) => [...prev, created]);
      if (isCloudConfigured && supabase && authSession) {
        await supabase.from('shifts').insert({
          id: created.id,
          tenant_id: created.tenantId,
          name: created.name,
          start_time: created.startTime,
          end_time: created.endTime,
          crosses_midnight: created.crossesMidnight,
          assigned_user_ids: created.assignedUserIds
        });
      }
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
  // 8. PANTALLA DE LOGIN REAL (CUANDO SUPABASE ESTÁ CONECTADO)
  // ============================================================================
  if (isCloudConfigured && !authSession) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Building2 className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">
                HotelOps <span className="text-amber-400 font-normal">FrontDesk</span>
              </h1>
              <p className="text-xs text-slate-400">Acceso Operativo • Sincronización Cloud Activa</p>
            </div>
          </div>

          <form onSubmit={handleCloudLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Correo electrónico del empleado
              </label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="recepcion@tuhotel.com"
                className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                required
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              {authLoading ? 'Verificando acceso...' : 'Entrar al Turno'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 9. RENDERIZADO PRINCIPAL DE LA INTERFAZ OPERATIVA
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
          {/* Identidad del Hotel y Estado de Nube */}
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
                  {tenantName}
                </span>
                {isCloudConfigured ? (
                  <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    <Cloud className="w-3 h-3" /> {isSyncing ? 'Sincronizando...' : 'Nube Activa'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    <CloudOff className="w-3 h-3" /> Modo Local Demo
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Fecha Operativa: <strong className="text-slate-200">{operationalDate}</strong> • Continuidad entre turnos activa
              </p>
            </div>
          </div>

          {/* Control de Fecha Operativa + Usuario Activo */}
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

            {isCloudConfigured ? (
              <div className="flex items-center gap-3 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    currentUser.role === 'ADMIN'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-sky-500 text-white'
                  }`}
                >
                  {currentUser.avatar}
                </div>
                <div className="hidden sm:block">
                  <div className="text-xs font-bold text-white">{currentUser.name}</div>
                  <div className="text-[10px] text-slate-400">
                    {currentUser.role === 'ADMIN' ? 'Dirección' : 'Recepción'}
                  </div>
                </div>
                <button
                  onClick={handleCloudLogout}
                  title="Cerrar sesión"
                  className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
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
