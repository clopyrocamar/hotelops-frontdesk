import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  CheckCircle2, Clock, ArrowRightLeft, ShieldCheck,
  Users, Calendar, ClipboardList, BarChart3, History, Play,
  CheckSquare, Plus, Download, Eye, Edit,
  AlertCircle, FileText, Building2,
  X, Check, Cloud, CloudOff, Lock, LogOut, KeyRound, Printer, Award
} from 'lucide-react';

// ============================================================================
// 0. CONFIGURACIÓN DE CONEXIÓN DIRECTA A BASE DE DATOS (SUPABASE)
// ============================================================================
const SUPABASE_URL = import.meta?.env?.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta?.env?.VITE_SUPABASE_ANON_KEY || '';
const isCloudConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const supabase = isCloudConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// ============================================================================
// 1. DATOS INICIALES (SINCRONIZADOS CON SUPABASE SI ESTÁ CONFIGURADO)
// ============================================================================

const INITIAL_TENANT = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Grand Hotel Mediterráneo ****',
  timezone: 'Europe/Madrid'
};

const INITIAL_USERS = [
  {
    id: 'u-admin-1',
    tenantId: INITIAL_TENANT.id,
    name: 'Dirección / Administración',
    email: 'direccion@hotel.com',
    pin: '26553',
    role: 'ADMIN',
    active: true,
    avatar: 'AD',
    department: 'Dirección General'
  },
  {
    id: 'u-rec-1',
    tenantId: INITIAL_TENANT.id,
    name: 'Carlos Mendoza',
    email: 'cmendoza@hotel.com',
    pin: '1111',
    role: 'RECEPTIONIST',
    active: true,
    avatar: 'CM',
    department: 'Recepción - Mañana'
  },
  {
    id: 'u-rec-2',
    tenantId: INITIAL_TENANT.id,
    name: 'Lucía Fernández',
    email: 'lfernandez@hotel.com',
    pin: '2222',
    role: 'RECEPTIONIST',
    active: true,
    avatar: 'LF',
    department: 'Recepción - Tarde'
  },
  {
    id: 'u-rec-3',
    tenantId: INITIAL_TENANT.id,
    name: 'Javier Soler',
    email: 'jsoler@hotel.com',
    pin: '3333',
    role: 'RECEPTIONIST',
    active: true,
    avatar: 'JS',
    department: 'Recepción - Noche'
  }
];

const INITIAL_SHIFTS = [
  {
    id: 'shift-morning',
    tenantId: INITIAL_TENANT.id,
    name: 'Turno Mañana',
    code: 'M',
    startTime: '07:00',
    endTime: '15:00',
    crossesMidnight: false,
    assignedUserIds: ['u-rec-1']
  },
  {
    id: 'shift-afternoon',
    tenantId: INITIAL_TENANT.id,
    name: 'Turno Tarde',
    code: 'T',
    startTime: '15:00',
    endTime: '23:00',
    crossesMidnight: false,
    assignedUserIds: ['u-rec-2']
  },
  {
    id: 'shift-night',
    tenantId: INITIAL_TENANT.id,
    name: 'Turno Noche (Auditoría)',
    code: 'N',
    startTime: '23:00',
    endTime: '07:00',
    crossesMidnight: true,
    assignedUserIds: ['u-rec-3']
  }
];

const INITIAL_TASK_TEMPLATES = [
  {
    id: 'tpl-1',
    tenantId: INITIAL_TENANT.id,
    title: 'Revisión de llegadas VIP y asignación de habitaciones',
    description: 'Verificar reservas VIP del día, confirmar amenidades con Pisos y bloquear habitaciones silenciosas.',
    category: 'Reservas y VIP',
    frequency: 'DAILY',
    scheduleConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    shiftIds: ['shift-morning'],
    deadlineTime: '11:30',
    priority: 'HIGH',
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
    priority: 'URGENT',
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
    priority: 'URGENT',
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
    priority: 'HIGH',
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
    scheduleConfig: { daysOfWeek: [2] },
    shiftIds: ['shift-afternoon'],
    deadlineTime: '20:00',
    priority: 'MEDIUM',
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
    scheduleConfig: { anchorDate: '2026-11-24' },
    shiftIds: ['shift-morning'],
    deadlineTime: '13:00',
    priority: 'HIGH',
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
    scheduleConfig: { month: 12, day: 8 },
    shiftIds: ['shift-morning'],
    deadlineTime: '14:00',
    priority: 'MEDIUM',
    requiresAdminReview: true,
    active: true
  }
];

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
    originalDate: '2026-12-07',
    originShiftId: 'shift-night',
    originShiftName: 'Turno Noche (Auditoría)',
    originUserId: 'u-rec-3',
    originUserName: 'Javier Soler',
    currentShiftId: 'shift-morning',
    currentUserId: 'u-rec-1',
    transferCount: 1,
    status: 'PENDING',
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
  },
  {
    id: 'rep-2',
    date: '2026-12-07',
    shiftId: 'shift-afternoon',
    shiftName: 'Turno Tarde',
    userId: 'u-rec-2',
    userName: 'Lucía Fernández',
    startedAt: '2026-12-07 15:00',
    closedAt: '2026-12-07 22:52',
    totalTasks: 5,
    completedCount: 4,
    pendingTransferredCount: 1,
    blockedCount: 0,
    inheritedCount: 0,
    complianceRate: 80,
    generalNotes: 'Check-ins de grupos completados sin incidencias. Factura proforma transferida por horario bancario.',
    taskSnapshots: [
      { title: 'Arqueo de caja y cierre parcial de TPV', status: 'COMPLETED', origin: 'Turno Actual' },
      { title: 'Control semanal de facturas pendientes de cobro', status: 'COMPLETED', origin: 'Turno Actual' },
      { title: 'Verificación de reservas No-Show del día', status: 'COMPLETED', origin: 'Turno Actual' },
      { title: 'Preparación listado llegadas día siguiente', status: 'COMPLETED', origin: 'Turno Actual' },
      { title: 'Reclamación factura proforma Agencia Viajes Sol', status: 'PENDING', origin: 'Turno Actual', reason: 'Falta de información o recursos' }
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
// 2. UTILIDADES DE CALENDARIO REAL, TURNOS NOCTURNOS Y GENERACIÓN DE PDF
// ============================================================================

function shouldTemplateRunOnDate(template, dateStr) {
  if (!template.active) return false;
  const targetDate = new Date(dateStr + 'T12:00:00');
  const dayOfWeek = targetDate.getDay();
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

// Generador nativo de Acta/Reporte PDF de alta calidad (sin dependencias externas)
function exportShiftReportToPDF(report, hotelName) {
  const printWindow = window.open('', '_blank', 'width=900,height=750');
  if (!printWindow) {
    alert('Por favor permite las ventanas emergentes en tu navegador para descargar/imprimir el PDF del reporte.');
    return;
  }

  const completedTasks = (report.taskSnapshots || []).filter(
    (t) => t.status === 'COMPLETED' || t.status === 'PENDING_REVIEW'
  );
  const pendingTasks = (report.taskSnapshots || []).filter(
    (t) => t.status !== 'COMPLETED' && t.status !== 'PENDING_REVIEW'
  );

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8" />
      <title>Acta_Cierre_${report.date}_${report.shiftName.replace(/\s+/g, '_')}</title>
      <style>
        * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
        body { margin: 0; padding: 32px; color: #0f172a; background: #fff; font-size: 12px; line-height: 1.5; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; }
        .hotel-name { font-size: 18px; font-weight: 800; color: #0f172a; margin: 0; }
        .doc-title { font-size: 13px; font-weight: 700; color: #b45309; text-transform: uppercase; letter-spacing: 0.5px; margin: 4px 0 0 0; }
        .meta-box { text-align: right; font-size: 11px; color: #475569; }
        .grid-info { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-bottom: 20px; }
        .grid-info div strong { color: #0f172a; }
        .kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 22px; }
        .kpi-card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; text-align: center; }
        .kpi-val { font-size: 20px; font-weight: 800; color: #0f172a; }
        .kpi-lbl { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; }
        h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.4px; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px; margin: 20px 0 10px 0; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
        th { background: #f1f5f9; text-align: left; padding: 8px 10px; font-size: 11px; border: 1px solid #cbd5e1; color: #334155; }
        td { padding: 8px 10px; border: 1px solid #e2e8f0; font-size: 11px; vertical-align: top; }
        .badge-ok { display: inline-block; padding: 2px 7px; border-radius: 4px; background: #dcfce7; color: #166534; font-weight: 700; font-size: 10px; }
        .badge-pend { display: inline-block; padding: 2px 7px; border-radius: 4px; background: #fef3c7; color: #92400e; font-weight: 700; font-size: 10px; }
        .notes-box { background: #f8fafc; border-left: 4px solid #0f172a; padding: 12px; border-radius: 4px; margin-bottom: 28px; }
        .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 40px; page-break-inside: avoid; }
        .sig-line { border-top: 1px solid #64748b; padding-top: 6px; font-size: 11px; color: #475569; text-align: center; }
        .footer { margin-top: 30px; text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 10px; }
        @media print {
          body { padding: 16px; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="no-print" style="background:#0f172a;color:#fff;padding:10px 16px;border-radius:8px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;">
        <span><strong>Vista previa de documento PDF</strong> — Guarda como PDF o imprime para archivo</span>
        <button onclick="window.print()" style="background:#f59e0b;color:#0f172a;border:none;padding:7px 14px;border-radius:6px;font-weight:700;cursor:pointer;">Guardar / Imprimir PDF</button>
      </div>

      <div class="header">
        <div>
          <p class="hotel-name">${hotelName}</p>
          <p class="doc-title">Acta Oficial de Cierre de Turno — Recepción</p>
        </div>
        <div class="meta-box">
          <div><strong>ID Acta:</strong> ${report.id.slice(0, 8).toUpperCase()}</div>
          <div><strong>Fecha Operativa:</strong> ${report.date}</div>
          <div><strong>Emitido:</strong> ${new Date().toLocaleString('es-ES')}</div>
        </div>
      </div>

      <div class="grid-info">
        <div><strong>Turno Cubierto:</strong> ${report.shiftName}</div>
        <div><strong>Responsable del Turno:</strong> ${report.userName}</div>
        <div><strong>Hora Inicio:</strong> ${report.startedAt}</div>
        <div><strong>Hora Cierre:</strong> ${report.closedAt}</div>
      </div>

      <div class="kpi-row">
        <div class="kpi-card">
          <div class="kpi-val">${report.totalTasks}</div>
          <div class="kpi-lbl">Tareas Totales</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val" style="color:#15803d;">${report.completedCount}</div>
          <div class="kpi-lbl">Completadas</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val" style="color:#b45309;">${report.pendingTransferredCount}</div>
          <div class="kpi-lbl">Transferidas Relevo</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val">${report.complianceRate}%</div>
          <div class="kpi-lbl">Cumplimiento</div>
        </div>
      </div>

      <h2>1. Tareas Completadas en el Turno (${completedTasks.length})</h2>
      ${
        completedTasks.length === 0
          ? '<p style="color:#64748b;">No se completaron tareas durante este turno.</p>'
          : `<table>
              <thead>
                <tr>
                  <th style="width:55%;">Tarea Realizada</th>
                  <th style="width:25%;">Procedencia</th>
                  <th style="width:20%;">Estado Final</th>
                </tr>
              </thead>
              <tbody>
                ${completedTasks
                  .map(
                    (t) => `
                  <tr>
                    <td><strong>${t.title}</strong></td>
                    <td>${t.origin || 'Turno Actual'}</td>
                    <td><span class="badge-ok">${t.status === 'PENDING_REVIEW' ? 'Pend. Validación Dir.' : 'Completada'}</span></td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>`
      }

      <h2>2. Tareas Pendientes Transferidas al Siguiente Turno (${pendingTasks.length})</h2>
      ${
        pendingTasks.length === 0
          ? '<p style="color:#15803d;font-weight:600;">Todas las tareas asignadas fueron resueltas. Sin pendientes para el relevo.</p>'
          : `<table>
              <thead>
                <tr>
                  <th style="width:40%;">Tarea Transferida</th>
                  <th style="width:20%;">Procedencia</th>
                  <th style="width:40%;">Motivo Justificado y Observaciones</th>
                </tr>
              </thead>
              <tbody>
                ${pendingTasks
                  .map(
                    (t) => `
                  <tr>
                    <td><strong>${t.title}</strong></td>
                    <td>${t.origin || 'Turno Actual'}</td>
                    <td>
                      <span class="badge-pend">${t.reason || 'Transferida'}</span>
                      ${t.note ? `<div style="margin-top:4px;color:#334155;">${t.note}</div>` : ''}
                    </td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>`
      }

      <h2>3. Observaciones Generales para el Relevo</h2>
      <div class="notes-box">
        ${report.generalNotes || 'Sin observaciones generales adicionales.'}
      </div>

      <div class="signatures">
        <div class="sig-line">Firma Recepcionista Saliente<br/><strong>${report.userName}</strong></div>
        <div class="sig-line">Supervisión / Vº Bº Dirección</div>
      </div>

      <div class="footer">
        Documento generado automáticamente por HotelOps FrontDesk • Registro operativo verificable e inmutable
      </div>

      <script>
        window.onload = function() {
          setTimeout(function() { window.print(); }, 300);
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}

// Exportación PDF de Evaluación Global de Empleados y Reportes Filtrados
function exportEvaluationSummaryToPDF(evaluationStats, filteredReports, hotelName, dateFilterLabel) {
  const printWindow = window.open('', '_blank', 'width=950,height=780');
  if (!printWindow) {
    alert('Por favor permite las ventanas emergentes en tu navegador para generar el PDF.');
    return;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8" />
      <title>Informe_Evaluacion_Operativa_${new Date().toISOString().split('T')[0]}</title>
      <style>
        * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
        body { margin: 0; padding: 32px; color: #0f172a; background: #fff; font-size: 12px; line-height: 1.5; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0f172a; padding-bottom: 14px; margin-bottom: 22px; }
        .hotel-name { font-size: 18px; font-weight: 800; margin: 0; }
        .doc-title { font-size: 13px; font-weight: 700; color: #b45309; text-transform: uppercase; margin: 4px 0 0 0; }
        h2 { font-size: 13px; text-transform: uppercase; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px; margin: 22px 0 10px 0; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th { background: #f1f5f9; text-align: left; padding: 8px 10px; font-size: 11px; border: 1px solid #cbd5e1; color: #334155; }
        td { padding: 8px 10px; border: 1px solid #e2e8f0; font-size: 11px; }
        .score-high { color: #15803d; font-weight: 800; }
        .score-mid { color: #b45309; font-weight: 800; }
        @media print { .no-print { display: none; } body { padding: 16px; } }
      </style>
    </head>
    <body>
      <div class="no-print" style="background:#0f172a;color:#fff;padding:10px 16px;border-radius:8px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;">
        <span><strong>Informe Ejecutivo de Evaluación Operativa</strong></span>
        <button onclick="window.print()" style="background:#f59e0b;color:#0f172a;border:none;padding:7px 14px;border-radius:6px;font-weight:700;cursor:pointer;">Guardar / Imprimir PDF</button>
      </div>

      <div class="header">
        <div>
          <p class="hotel-name">${hotelName}</p>
          <p class="doc-title">Informe de Reportes y Evaluación de Desempeño — Recepción</p>
        </div>
        <div style="text-align:right;font-size:11px;color:#475569;">
          <div><strong>Filtro aplicado:</strong> ${dateFilterLabel}</div>
          <div><strong>Fecha emisión:</strong> ${new Date().toLocaleString('es-ES')}</div>
        </div>
      </div>

      <h2>1. Evaluación de Cumplimiento por Empleado</h2>
      <table>
        <thead>
          <tr>
            <th>Empleado</th>
            <th>Departamento</th>
            <th>Turnos Cerrados</th>
            <th>Tareas Asignadas</th>
            <th>Completadas</th>
            <th>Transferidas</th>
            <th>% Cumplimiento</th>
          </tr>
        </thead>
        <tbody>
          ${evaluationStats
            .map(
              (st) => `
            <tr>
              <td><strong>${st.name}</strong></td>
              <td>${st.department}</td>
              <td>${st.shiftsCount}</td>
              <td>${st.totalTasks}</td>
              <td>${st.completedTasks}</td>
              <td>${st.transferredTasks}</td>
              <td class="${st.avgCompliance >= 80 ? 'score-high' : 'score-mid'}">${st.avgCompliance}%</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>

      <h2>2. Historial Detallado de Cierres Incluidos (${filteredReports.length})</h2>
      <table>
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Turno</th>
            <th>Empleado</th>
            <th>Completadas / Total</th>
            <th>Transferidas</th>
            <th>Cumplimiento</th>
          </tr>
        </thead>
        <tbody>
          ${filteredReports
            .map(
              (r) => `
            <tr>
              <td>${r.date}</td>
              <td>${r.shiftName}</td>
              <td><strong>${r.userName}</strong></td>
              <td>${r.completedCount} / ${r.totalTasks}</td>
              <td>${r.pendingTransferredCount}</td>
              <td><strong>${r.complianceRate}%</strong></td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>

      <script>
        window.onload = function() {
          setTimeout(function() { window.print(); }, 300);
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}

// ============================================================================
// 3. COMPONENTE PRINCIPAL
// ============================================================================

export default function App() {
  const [isSyncing, setIsSyncing] = useState(false);
  const [operationalDate, setOperationalDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [tenantName, setTenantName] = useState(INITIAL_TENANT.name);
  const [users, setUsers] = useState(INITIAL_USERS);

  // Acceso por desplegable de usuarios + PIN
  const [currentUserId, setCurrentUserId] = useState(null);
  const [loginSelectedUserId, setLoginSelectedUserId] = useState(INITIAL_USERS[0].id);
  const [loginPinInput, setLoginPinInput] = useState('');
  const [loginError, setLoginError] = useState('');

  const [activeTab, setActiveTab] = useState('workbench');

  const [shifts, setShifts] = useState(INITIAL_SHIFTS);
  const [templates, setTemplates] = useState(INITIAL_TASK_TEMPLATES);
  const [taskInstances, setTaskInstances] = useState(INITIAL_TASK_INSTANCES);
  const [auditLogs, setAuditLogs] = useState(INITIAL_AUDIT_LOGS);
  const [shiftReports, setShiftReports] = useState(INITIAL_SHIFT_REPORTS);

  // Estado del Turno Activo
  const [activeShiftSession, setActiveShiftSession] = useState(null);
  const [selectedShiftToStart, setSelectedShiftToStart] = useState('shift-morning');

  // Filtros de la pestaña Reportes y Evaluación
  const [reportFilterUser, setReportFilterUser] = useState('ALL');
  const [reportFilterShift, setReportFilterShift] = useState('ALL');
  const [reportFilterDateFrom, setReportFilterDateFrom] = useState('');
  const [reportFilterDateTo, setReportFilterDateTo] = useState('');

  // Modales y Notificaciones
  const [toast, setToast] = useState(null);
  const [selectedTaskModal, setSelectedTaskModal] = useState(null);
  const [isClosingShiftModal, setIsClosingShiftModal] = useState(false);
  const [closeShiftJustifications, setCloseShiftJustifications] = useState({});
  const [closeShiftGeneralNotes, setCloseShiftGeneralNotes] = useState('');
  const [autoExportPdfOnClose, setAutoExportPdfOnClose] = useState(true);
  const [viewingReportModal, setViewingReportModal] = useState(null);
  const [viewingTaskHistoryModal, setViewingTaskHistoryModal] = useState(null);

  // Formularios de Administración
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [editingShift, setEditingShift] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  const currentUser = useMemo(
    () => (currentUserId ? users.find((u) => u.id === currentUserId) || null : null),
    [users, currentUserId]
  );

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Cargar datos desde Supabase al iniciar
  const loadCloudData = async () => {
    if (!supabase) return;
    setIsSyncing(true);
    try {
      const [
        { data: dbTenants },
        { data: dbUsers },
        { data: dbShifts },
        { data: dbTemplates },
        { data: dbInstances },
        { data: dbReports },
        { data: dbLogs }
      ] = await Promise.all([
        supabase.from('tenants').select('*').limit(1),
        supabase.from('profiles').select('*').eq('active', true),
        supabase.from('shifts').select('*'),
        supabase.from('task_templates').select('*'),
        supabase.from('task_instances').select('*'),
        supabase.from('shift_reports').select('*').order('closed_at', { ascending: false }),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100)
      ]);

      if (dbTenants?.[0]?.name) {
        setTenantName(dbTenants[0].name);
      }

      if (dbUsers?.length) {
        const mappedUsers = dbUsers.map((u) => ({
          id: u.id,
          tenantId: u.tenant_id || INITIAL_TENANT.id,
          name: u.full_name,
          email: u.email || '',
          pin: u.pin || (u.role === 'ADMIN' ? '26553' : '1111'),
          role: u.role,
          active: u.active,
          avatar: u.full_name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2),
          department: u.department || 'Recepción'
        }));
        setUsers(mappedUsers);
        setLoginSelectedUserId(mappedUsers[0].id);
      }

      if (dbShifts?.length) {
        setShifts(
          dbShifts.map((s) => ({
            id: s.id,
            tenantId: s.tenant_id || INITIAL_TENANT.id,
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
            tenantId: t.tenant_id || INITIAL_TENANT.id,
            title: t.title,
            description: t.description || '',
            category: t.category || 'Operativa',
            frequency: t.frequency,
            scheduleConfig: t.schedule_config || {},
            shiftIds: t.shift_ids || [],
            deadlineTime: t.deadline_time ? t.deadline_time.slice(0, 5) : '',
            priority: t.priority || 'MEDIUM',
            requiresAdminReview: t.requires_admin_review || false,
            active: t.active
          }))
        );
      }

      if (dbInstances) {
        setTaskInstances(
          dbInstances.map((i) => ({
            id: i.id,
            templateId: i.template_id,
            tenantId: i.tenant_id || INITIAL_TENANT.id,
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
      console.error('Error sincronizando datos con Supabase:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    if (isCloudConfigured) {
      loadCloudData();
    }
  }, []);

  // ============================================================================
  // 4. VALIDACIÓN DE PIN Y CAMBIO DE USUARIO
  // ============================================================================

  const handlePinLogin = (e) => {
    e.preventDefault();
    setLoginError('');
    const targetUser = users.find((u) => u.id === loginSelectedUserId && u.active);
    if (!targetUser) {
      setLoginError('Selecciona un usuario válido.');
      return;
    }

    const expectedPin = targetUser.role === 'ADMIN' && !targetUser.pin ? '26553' : targetUser.pin;
    if (loginPinInput.trim() !== expectedPin) {
      setLoginError('PIN incorrecto. Verifica el código asignado a este usuario.');
      setLoginPinInput('');
      return;
    }

    setCurrentUserId(targetUser.id);
    setLoginPinInput('');
    setActiveTab(targetUser.role === 'ADMIN' ? 'admin_dashboard' : 'workbench');
    showToast(`Acceso autorizado: ${targetUser.name}`, 'success');
  };

  const handleLogoutToSelector = () => {
    if (activeShiftSession) {
      showToast('Tienes un turno abierto. Realiza el cierre de turno antes de cambiar de usuario.', 'error');
      return;
    }
    setLoginSelectedUserId(currentUserId || users[0]?.id);
    setLoginPinInput('');
    setLoginError('');
    setCurrentUserId(null);
  };

  const addAuditLog = async (action, entity, details) => {
    if (!currentUser) return;
    const now = new Date();
    const timeStr = `${operationalDate} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const newLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      timestamp: timeStr,
      userId: currentUser.id,
      userName: currentUser.name,
      role: currentUser.role,
      action,
      entity,
      details
    };
    setAuditLogs((prev) => [newLog, ...prev]);

    if (isCloudConfigured && supabase) {
      await supabase.from('audit_logs').insert({
        tenant_id: currentUser.tenantId || INITIAL_TENANT.id,
        user_id: currentUser.id,
        user_name: currentUser.name,
        action,
        entity,
        details
      });
    }
  };

  // ============================================================================
  // 5. LÓGICA DE INICIO DE TURNO Y CONTINUIDAD AUTOMÁTICA
  // ============================================================================

  const handleStartShift = async () => {
    const shiftObj = shifts.find((s) => s.id === selectedShiftToStart);
    if (!shiftObj) return;

    const now = new Date();
    const startTimeStr = `${operationalDate} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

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

    if (isCloudConfigured && supabase) {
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

  const myShiftTasks = useMemo(() => {
    if (!activeShiftSession) return [];
    return taskInstances.filter(
      (t) =>
        t.currentShiftId === activeShiftSession.shiftId &&
        (t.status !== 'COMPLETED' || t.completedInSessionId === activeShiftSession.id)
    );
  }, [taskInstances, activeShiftSession]);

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

    if (isCloudConfigured && supabase && updatedTaskRecord) {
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

    showToast('Estado de tarea actualizado.', 'success');
  };

  // ============================================================================
  // 6. CIERRE OBLIGATORIO DE TURNO + GENERACIÓN AUTOMÁTICA DE PDF
  // ============================================================================

  const handleConfirmCloseShift = async () => {
    const uncompleted = myShiftTasks.filter(
      (t) => t.status !== 'COMPLETED' && t.status !== 'PENDING_REVIEW'
    );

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

    if (isCloudConfigured && supabase) {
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

    if (isCloudConfigured && supabase) {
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

    // Exportar PDF automáticamente al cerrar turno si está marcado
    if (autoExportPdfOnClose) {
      exportShiftReportToPDF(newReport, tenantName);
    }

    showToast('Turno cerrado, informe PDF generado y pendientes transferidos.', 'success');
  };

  // ============================================================================
  // 7. CÁLCULOS DE REPORTES Y EVALUACIÓN DE DESEMPEÑO
  // ============================================================================

  const filteredReports = useMemo(() => {
    return shiftReports.filter((r) => {
      if (currentUser?.role === 'RECEPTIONIST' && r.userId !== currentUser.id) {
        return false;
      }
      if (reportFilterUser !== 'ALL' && r.userId !== reportFilterUser) return false;
      if (reportFilterShift !== 'ALL' && r.shiftId !== reportFilterShift) return false;
      if (reportFilterDateFrom && r.date < reportFilterDateFrom) return false;
      if (reportFilterDateTo && r.date > reportFilterDateTo) return false;
      return true;
    });
  }, [shiftReports, currentUser, reportFilterUser, reportFilterShift, reportFilterDateFrom, reportFilterDateTo]);

  const employeeEvaluationStats = useMemo(() => {
    const receptionistUsers = users.filter((u) => u.role === 'RECEPTIONIST');
    return receptionistUsers.map((emp) => {
      const empReports = shiftReports.filter((r) => r.userId === emp.id);
      const shiftsCount = empReports.length;
      const totalTasks = empReports.reduce((acc, r) => acc + (r.totalTasks || 0), 0);
      const completedTasks = empReports.reduce((acc, r) => acc + (r.completedCount || 0), 0);
      const transferredTasks = empReports.reduce((acc, r) => acc + (r.pendingTransferredCount || 0), 0);
      const avgCompliance =
        totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : shiftsCount > 0 ? 100 : 0;

      return {
        id: emp.id,
        name: emp.name,
        avatar: emp.avatar,
        department: emp.department,
        shiftsCount,
        totalTasks,
        completedTasks,
        transferredTasks,
        avgCompliance
      };
    });
  }, [users, shiftReports]);

  // ============================================================================
  // 8. ACCIONES DE ADMINISTRACIÓN
  // ============================================================================

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    if (!editingTemplate.title.trim()) return;

    if (editingTemplate.id) {
      setTemplates((prev) =>
        prev.map((t) => (t.id === editingTemplate.id ? editingTemplate : t))
      );
      if (isCloudConfigured && supabase) {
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
      if (isCloudConfigured && supabase) {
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
      if (isCloudConfigured && supabase) {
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
      if (isCloudConfigured && supabase) {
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

  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!editingUser.pin || editingUser.pin.trim().length < 4) {
      showToast('El PIN debe tener al menos 4 dígitos.', 'error');
      return;
    }

    const initials = editingUser.name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    if (editingUser.id) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingUser.id ? { ...editingUser, avatar: initials || 'US' } : u
        )
      );
      if (isCloudConfigured && supabase) {
        await supabase
          .from('profiles')
          .update({
            full_name: editingUser.name,
            email: editingUser.email,
            pin: editingUser.pin.trim(),
            role: editingUser.role,
            department: editingUser.department,
            active: editingUser.active
          })
          .eq('id', editingUser.id);
      }
      addAuditLog('USER_UPDATED', editingUser.name, `Usuario o PIN actualizado (${editingUser.role}).`);
      showToast('Empleado y PIN actualizados correctamente.', 'success');
    } else {
      const newId = crypto.randomUUID();
      const created = {
        ...editingUser,
        id: newId,
        pin: editingUser.pin.trim(),
        tenantId: INITIAL_TENANT.id,
        avatar: initials || 'US'
      };
      setUsers((prev) => [...prev, created]);
      if (isCloudConfigured && supabase) {
        await supabase.from('profiles').insert({
          id: newId,
          tenant_id: INITIAL_TENANT.id,
          full_name: created.name,
          email: created.email,
          pin: created.pin,
          role: created.role,
          department: created.department,
          active: created.active
        });
      }
      addAuditLog('USER_CREATED', created.name, `Nuevo empleado registrado con rol ${created.role} y PIN asignado.`);
      showToast('Empleado creado y guardado con su PIN.', 'success');
    }
    setEditingUser(null);
  };

  const handleApproveAdminReview = async (taskId) => {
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
    if (isCloudConfigured && supabase) {
      await supabase
        .from('task_instances')
        .update({ status: 'COMPLETED' })
        .eq('id', taskId);
    }
    showToast('Tarea validada y marcada como Completada.', 'success');
  };

  const handleExportCSV = () => {
    const headers = ['Fecha', 'Turno', 'Empleado', 'Total Tareas', 'Completadas', 'Transferidas', 'Bloqueadas', '% Cumplimiento'];
    const rows = filteredReports.map((r) => [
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
    link.setAttribute('download', `reportes_evaluacion_recepcion_${operationalDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addAuditLog('REPORT_EXPORTED', 'Reportes y Evaluación', 'Exportación de datos operativos en formato Excel/CSV.');
    showToast('Informe exportado en formato compatible con Excel (.csv).', 'success');
  };

  // ============================================================================
  // 9. PANTALLA DE ACCESO CON DESPLEGABLE DE USUARIOS + PIN
  // ============================================================================

  if (!currentUser) {
    const activeUsersList = users.filter((u) => u.active);
    const selectedPreviewUser = activeUsersList.find((u) => u.id === loginSelectedUserId) || activeUsersList[0];

    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-800">
          <div className="bg-slate-950 p-6 text-center border-b border-slate-800">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 mx-auto mb-3">
              <Building2 className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              HotelOps <span className="text-amber-400 font-normal">FrontDesk</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">{tenantName}</p>
            <div className="mt-3">
              {isCloudConfigured ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <Cloud className="w-3 h-3" /> {isSyncing ? 'Cargando usuarios...' : 'Conectado a Base de Datos'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  <CloudOff className="w-3 h-3" /> Modo Local Activo
                </span>
              )}
            </div>
          </div>

          <form onSubmit={handlePinLogin} className="p-6 sm:p-8 space-y-5">
            <div className="text-center">
              <h2 className="text-base font-bold text-slate-900">Control de Acceso por PIN</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Despliega tu usuario e introduce tu código PIN asignado
              </p>
            </div>

            {loginError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3 rounded-xl flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Selecciona tu Usuario
              </label>
              <select
                value={loginSelectedUserId || ''}
                onChange={(e) => {
                  setLoginSelectedUserId(e.target.value);
                  setLoginPinInput('');
                  setLoginError('');
                }}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900 bg-slate-50 focus:outline-none focus:border-slate-900 focus:bg-white"
              >
                {activeUsersList.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} — ({u.role === 'ADMIN' ? 'Administración' : u.department})
                  </option>
                ))}
              </select>
            </div>

            {selectedPreviewUser && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                    selectedPreviewUser.role === 'ADMIN'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 text-white'
                  }`}
                >
                  {selectedPreviewUser.avatar}
                </div>
                <div className="text-xs">
                  <div className="font-bold text-slate-900">{selectedPreviewUser.name}</div>
                  <div className="text-slate-500">
                    Perfil: <strong>{selectedPreviewUser.role === 'ADMIN' ? 'Dirección / Administrador' : 'Recepción Operativa'}</strong>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Código PIN Personal
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  autoFocus
                  value={loginPinInput}
                  onChange={(e) => setLoginPinInput(e.target.value)}
                  placeholder="Introduce tu PIN..."
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-base font-bold tracking-widest focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4 text-amber-400" />
              Entrar al Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 10. INTERFAZ OPERATIVA (UNA VEZ VALIDADO EL PIN)
  // ============================================================================

  const kpiPendingReviewCount = taskInstances.filter((t) => t.status === 'PENDING_REVIEW').length;
  const kpiActivePendingCount = taskInstances.filter((t) => t.status !== 'COMPLETED').length;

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

      {/* BARRA SUPERIOR OPERATIVA */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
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
                    <Cloud className="w-3 h-3" /> {isSyncing ? 'Sincronizando...' : 'Base de Datos Activa'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    <CloudOff className="w-3 h-3" /> Modo Local
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Fecha Operativa: <strong className="text-slate-200">{operationalDate}</strong> • Continuidad entre turnos activa
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden lg:flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
              <Calendar className="w-4 h-4 text-amber-400" />
              <span className="text-xs text-slate-300">Fecha:</span>
              <input
                type="date"
                value={operationalDate}
                onChange={(e) => setOperationalDate(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2.5 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                  currentUser.role === 'ADMIN'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-sky-500 text-slate-950'
                }`}
              >
                {currentUser.avatar}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-bold text-white leading-tight">{currentUser.name}</div>
                <div className="text-[10px] text-slate-400 leading-tight">
                  {currentUser.role === 'ADMIN' ? 'Administración' : currentUser.department}
                </div>
              </div>
              <button
                onClick={handleLogoutToSelector}
                title="Cambiar de usuario (requiere PIN)"
                className="ml-1 px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-amber-500 hover:text-slate-950 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Cambiar Usuario</span>
              </button>
            </div>
          </div>
        </div>

        {/* NAVEGACIÓN PRINCIPAL SEGÚN ROL */}
        <div className="bg-slate-800/60 border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto py-1.5">
            {currentUser.role === 'RECEPTIONIST' ? (
              <>
                <button
                  onClick={() => setActiveTab('workbench')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'workbench'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <ClipboardList className="w-4 h-4" />
                  Mi Turno Operativo
                </button>
                <button
                  onClick={() => setActiveTab('reports_evaluation')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'reports_evaluation'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  Reportes y Evaluación PDF
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setActiveTab('admin_dashboard')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'admin_dashboard'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  Supervisión General
                </button>
                <button
                  onClick={() => setActiveTab('reports_evaluation')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'reports_evaluation'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Award className="w-4 h-4" />
                  Reportes y Evaluación PDF
                </button>
                <button
                  onClick={() => setActiveTab('admin_tasks')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'admin_tasks'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <CheckSquare className="w-4 h-4" />
                  Tareas Maestras ({templates.length})
                </button>
                <button
                  onClick={() => setActiveTab('admin_shifts')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'admin_shifts'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  Turnos y Horarios
                </button>
                <button
                  onClick={() => setActiveTab('admin_users')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'admin_users'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Usuarios y PINs
                </button>
                <button
                  onClick={() => setActiveTab('admin_audit')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'admin_audit'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <History className="w-4 h-4" />
                  Auditoría
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* ==================================================================== */}
        {/* VISTA RECEPCIONISTA: MESA DE TRABAJO Y CONTINUIDAD ENTRE TURNOS       */}
        {/* ==================================================================== */}
        {currentUser.role === 'RECEPTIONIST' && activeTab === 'workbench' && (
          <div className="space-y-6">
            {!activeShiftSession ? (
              <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Play className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Hola, {currentUser.name} — Iniciar Turno de Recepción
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Al iniciar tu jornada, el sistema cargará automáticamente las tareas programadas para tu turno y heredará las tareas pendientes del turno anterior sin duplicar registros.
                    </p>
                  </div>
                </div>

                {kpiActivePendingCount > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                    <ArrowRightLeft className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-900">
                      <p className="font-bold">
                        Hay {kpiActivePendingCount} tarea(s) pendiente(s) de turnos anteriores esperando relevo:
                      </p>
                      <ul className="mt-1.5 space-y-1 list-disc list-inside text-amber-800">
                        {taskInstances
                          .filter((t) => t.status !== 'COMPLETED')
                          .map((t) => (
                            <li key={t.id}>
                              <strong>{t.title}</strong> (Origen: {t.originShiftName} • Traspasos: {t.transferCount})
                            </li>
                          ))}
                      </ul>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Selecciona el turno que vas a cubrir ({operationalDate})
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {shifts.map((s) => {
                      const dur = calculateShiftDuration(s.startTime, s.endTime);
                      const isSelected = selectedShiftToStart === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSelectedShiftToStart(s.id)}
                          className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                              : 'border-slate-200 bg-slate-50 hover:border-slate-300 text-slate-900'
                          }`}
                        >
                          <div className="font-bold text-sm">{s.name}</div>
                          <div className={`text-xs mt-1 ${isSelected ? 'text-amber-300' : 'text-slate-600'}`}>
                            {s.startTime} - {s.endTime} ({dur.formatted})
                          </div>
                          {s.crossesMidnight && (
                            <span
                              className={`inline-block mt-2 text-[10px] px-2 py-0.5 rounded font-semibold ${
                                isSelected ? 'bg-indigo-500/30 text-indigo-200' : 'bg-indigo-100 text-indigo-700'
                              }`}
                            >
                              Cruza medianoche
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={handleStartShift}
                  className="w-full py-3.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Iniciar Turno y Cargar Hoja de Trabajo
                </button>
              </div>
            ) : (
              /* PANEL CON TURNO ACTIVO */
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Clock className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          Turno Activo
                        </span>
                        <h2 className="text-lg font-bold text-slate-900">
                          {activeShiftSession.shiftName}
                        </h2>
                        <span className="text-xs text-slate-500">
                          ({activeShiftSession.startTime} - {activeShiftSession.endTime})
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Responsable: <strong>{activeShiftSession.userName}</strong> • Iniciado: {activeShiftSession.startedAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right hidden sm:block">
                      <div className="text-xs text-slate-500">Progreso del turno</div>
                      <div className="text-sm font-bold text-slate-900">
                        {myShiftTasks.filter((t) => t.status === 'COMPLETED' || t.status === 'PENDING_REVIEW').length} / {myShiftTasks.length} completadas
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setCloseShiftJustifications({});
                        setCloseShiftGeneralNotes('');
                        setAutoExportPdfOnClose(true);
                        setIsClosingShiftModal(true);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                    >
                      <CheckSquare className="w-4 h-4 text-amber-400" />
                      Cerrar Turno y Exportar PDF
                    </button>
                  </div>
                </div>

                {/* Lista de Tareas del Turno */}
                <div className="space-y-3">
                  {myShiftTasks.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
                      No hay tareas asignadas para este turno en la fecha seleccionada.
                    </div>
                  ) : (
                    [...myShiftTasks]
                      .sort((a, b) => b.transferCount - a.transferCount)
                      .map((task) => {
                        const isInherited = task.transferCount > 0;
                        const isDone = task.status === 'COMPLETED' || task.status === 'PENDING_REVIEW';
                        return (
                          <div
                            key={task.id}
                            className={`bg-white rounded-2xl border p-4 sm:p-5 transition-all ${
                              isDone
                                ? 'border-slate-200 bg-slate-50/70 opacity-80'
                                : isInherited
                                ? 'border-amber-300 shadow-sm ring-1 ring-amber-200/60'
                                : 'border-slate-200 shadow-sm'
                            }`}
                          >
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                              <div className="space-y-2 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  {isInherited ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                      <ArrowRightLeft className="w-3 h-3" />
                                      Heredada ({task.originShiftName} • {task.transferCount} traspaso{task.transferCount > 1 ? 's' : ''})
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700">
                                      Turno Actual
                                    </span>
                                  )}

                                  <span
                                    className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                                      task.priority === 'URGENT'
                                        ? 'bg-rose-100 text-rose-800'
                                        : task.priority === 'HIGH'
                                        ? 'bg-orange-100 text-orange-800'
                                        : 'bg-sky-100 text-sky-800'
                                    }`}
                                  >
                                    {task.priority === 'URGENT'
                                      ? 'Urgente'
                                      : task.priority === 'HIGH'
                                      ? 'Alta'
                                      : 'Normal'}
                                  </span>

                                  <span className="text-xs text-slate-500 font-medium">
                                    {task.category}
                                  </span>

                                  {task.deadlineTime && (
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                                      Límite: {task.deadlineTime}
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
                                <p className="text-xs text-slate-600">{task.description}</p>

                                {isInherited && (
                                  <div className="bg-amber-50/80 border border-amber-200/80 rounded-lg p-2.5 text-xs text-amber-950 space-y-1">
                                    <div>
                                      <strong>Origen:</strong> {task.originalDate} ({task.originShiftName} — {task.originUserName})
                                    </div>
                                    {task.lastTransferReason && (
                                      <div>
                                        <strong>Motivo traspaso anterior:</strong> {task.lastTransferReason}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {task.comments.length > 0 && (
                                  <div className="text-xs text-slate-600 bg-slate-100 rounded-lg px-3 py-2">
                                    <strong>Última nota ({task.comments[task.comments.length - 1].userName}):</strong>{' '}
                                    {task.comments[task.comments.length - 1].text}
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                                <span
                                  className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                                    task.status === 'COMPLETED'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : task.status === 'PENDING_REVIEW'
                                      ? 'bg-purple-100 text-purple-800'
                                      : task.status === 'BLOCKED'
                                      ? 'bg-rose-100 text-rose-800'
                                      : task.status === 'IN_PROGRESS'
                                      ? 'bg-blue-100 text-blue-800'
                                      : 'bg-slate-200 text-slate-800'
                                  }`}
                                >
                                  {task.status === 'COMPLETED'
                                    ? 'Completada'
                                    : task.status === 'PENDING_REVIEW'
                                    ? 'Pendiente Validación'
                                    : task.status === 'BLOCKED'
                                    ? 'Bloqueada'
                                    : task.status === 'IN_PROGRESS'
                                    ? 'En Curso'
                                    : 'Pendiente'}
                                </span>

                                {!isDone && (
                                  <button
                                    onClick={() => handleUpdateTaskStatus(task.id, 'COMPLETED')}
                                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Check className="w-4 h-4" />
                                    Completar
                                  </button>
                                )}

                                <button
                                  onClick={() => setSelectedTaskModal(task)}
                                  className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                                >
                                  Gestionar / Nota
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

        {/* ==================================================================== */}
        {/* PESTAÑA DEDICADA: REPORTES Y EVALUACIÓN CON EXPORTACIÓN A PDF        */}
        {/* ==================================================================== */}
        {activeTab === 'reports_evaluation' && (
          <div className="space-y-6">
            {/* Cabecera y botones de exportación global */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  Reportes Operativos y Evaluación de Desempeño
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Consulta el rendimiento por empleado y descarga cualquier acta de cierre de turno en formato PDF oficial
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {currentUser.role === 'ADMIN' && (
                  <>
                    <button
                      onClick={() =>
                        exportEvaluationSummaryToPDF(
                          employeeEvaluationStats,
                          filteredReports,
                          tenantName,
                          reportFilterUser === 'ALL'
                            ? 'Todo el equipo'
                            : users.find((u) => u.id === reportFilterUser)?.name || 'Filtrado'
                        )
                      }
                      className="px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      Exportar Evaluación PDF
                    </button>
                    <button
                      onClick={handleExportCSV}
                      className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Excel (.csv)
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Cuadro de Evaluación por Empleado (Visible para Dirección) */}
            {currentUser.role === 'ADMIN' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-200">
                  <h3 className="text-sm font-bold text-slate-900">
                    Evaluación Individual del Equipo de Recepción
                  </h3>
                  <p className="text-xs text-slate-500">
                    Métricas acumuladas de cumplimiento, tareas ejecutadas y traspasos al relevo
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5">
                  {employeeEvaluationStats.map((emp) => (
                    <div
                      key={emp.id}
                      className="border border-slate-200 rounded-2xl p-4 bg-slate-50/60 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                            {emp.avatar}
                          </div>
                          <div>
                            <div className="font-bold text-sm text-slate-900">{emp.name}</div>
                            <div className="text-[11px] text-slate-500">{emp.department}</div>
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                            emp.avgCompliance >= 80
                              ? 'bg-emerald-100 text-emerald-800'
                              : emp.avgCompliance >= 60
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {emp.avgCompliance}%
                        </span>
                      </div>

                      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            emp.avgCompliance >= 80 ? 'bg-emerald-600' : 'bg-amber-500'
                          }`}
                          style={{ width: `${emp.avgCompliance}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                        <div className="bg-white p-2 rounded-xl border border-slate-200">
                          <div className="font-bold text-slate-900">{emp.shiftsCount}</div>
                          <div className="text-[10px] text-slate-500">Turnos</div>
                        </div>
                        <div className="bg-white p-2 rounded-xl border border-slate-200">
                          <div className="font-bold text-emerald-700">{emp.completedTasks}</div>
                          <div className="text-[10px] text-slate-500">Hechas</div>
                        </div>
                        <div className="bg-white p-2 rounded-xl border border-slate-200">
                          <div className="font-bold text-amber-700">{emp.transferredTasks}</div>
                          <div className="text-[10px] text-slate-500">Traspasos</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Filtros de búsqueda de Reportes */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {currentUser.role === 'ADMIN' && (
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Filtrar por Empleado</label>
                  <select
                    value={reportFilterUser}
                    onChange={(e) => setReportFilterUser(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50"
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
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-600 mb-1">Filtrar por Turno</label>
                <select
                  value={reportFilterShift}
                  onChange={(e) => setReportFilterShift(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50"
                >
                  <option value="ALL">Todos los turnos</option>
                  {shifts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Desde fecha</label>
                <input
                  type="date"
                  value={reportFilterDateFrom}
                  onChange={(e) => setReportFilterDateFrom(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Hasta fecha</label>
                <input
                  type="date"
                  value={reportFilterDateTo}
                  onChange={(e) => setReportFilterDateTo(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50"
                />
              </div>
            </div>

            {/* Listado de Actas de Cierre con botón Exportar PDF individual */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Actas de Cierre de Turno ({filteredReports.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Cada acta registra las tareas realizadas, tareas transferidas y observaciones del turno
                  </p>
                </div>
              </div>

              {filteredReports.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No hay reportes de cierre que coincidan con los filtros seleccionados.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {filteredReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900">
                            {rep.date} — {rep.shiftName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                              rep.complianceRate >= 80
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {rep.complianceRate}% Cumplimiento
                          </span>
                        </div>
                        <div className="text-xs text-slate-600">
                          Responsable: <strong>{rep.userName}</strong> • Cerrado: {rep.closedAt}
                        </div>
                        <div className="text-xs text-slate-500">
                          Tareas completadas: <strong className="text-emerald-700">{rep.completedCount}</strong> de {rep.totalTasks} • Transferidas al relevo: <strong className="text-amber-700">{rep.pendingTransferredCount}</strong>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => setViewingReportModal(rep)}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                          Ver Detalle
                        </button>
                        <button
                          onClick={() => exportShiftReportToPDF(rep, tenantName)}
                          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <Printer className="w-4 h-4 text-amber-400" />
                          Exportar PDF
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* VISTAS DE DIRECCIÓN / ADMINISTRACIÓN                                 */}
        {/* ==================================================================== */}
        {currentUser.role === 'ADMIN' && activeTab === 'admin_dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="text-xs font-semibold text-slate-500">Tareas Activas / Heredadas</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{kpiActivePendingCount}</div>
                <div className="text-xs text-amber-600 mt-1 font-medium">En continuidad operativa</div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="text-xs font-semibold text-slate-500">Pendientes Validación Dirección</div>
                <div className="text-2xl font-bold text-purple-700 mt-1">{kpiPendingReviewCount}</div>
                <div className="text-xs text-slate-500 mt-1">Requieren revisión</div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="text-xs font-semibold text-slate-500">Tareas Maestras Activas</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {templates.filter((t) => t.active).length}
                </div>
                <div className="text-xs text-emerald-600 mt-1">Generación automática</div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="text-xs font-semibold text-slate-500">Actas de Cierre Emitidas</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{shiftReports.length}</div>
                <div className="text-xs text-slate-500 mt-1">Listas para exportar en PDF</div>
              </div>
            </div>

            {kpiPendingReviewCount > 0 && (
              <div className="bg-purple-50 border border-purple-200 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-purple-950 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-purple-700" />
                  Tareas Pendientes de Validación por Dirección
                </h3>
                <div className="space-y-2">
                  {taskInstances
                    .filter((t) => t.status === 'PENDING_REVIEW')
                    .map((t) => (
                      <div
                        key={t.id}
                        className="bg-white p-3.5 rounded-xl border border-purple-200 flex items-center justify-between gap-4"
                      >
                        <div>
                          <div className="font-bold text-sm text-slate-900">{t.title}</div>
                          <div className="text-xs text-slate-500">
                            Completada por {t.completedBy || 'Recepción'} • Origen: {t.originShiftName}
                          </div>
                        </div>
                        <button
                          onClick={() => handleApproveAdminReview(t.id)}
                          className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold cursor-pointer"
                        >
                          Aprobar y Cerrar
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-200">
                <h3 className="text-base font-bold text-slate-900">
                  Supervisión de Continuidad Operativa en Tiempo Real
                </h3>
                <p className="text-xs text-slate-500">
                  Trazabilidad completa de tareas en curso y traspasadas entre turnos
                </p>
              </div>
              <div className="divide-y divide-slate-200">
                {taskInstances.map((t) => (
                  <div key={t.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">{t.title}</span>
                        {t.transferCount > 0 && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[11px] font-bold">
                            {t.transferCount} traspaso(s)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        Origen: <strong>{t.originShiftName}</strong> ({t.originalDate}) • Estado: <strong>{t.status}</strong>
                      </div>
                    </div>
                    <button
                      onClick={() => setViewingTaskHistoryModal(t)}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-xs font-bold flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
                    >
                      <History className="w-4 h-4" />
                      Ver Trazabilidad
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* GESTIÓN DE TAREAS MAESTRAS */}
        {currentUser.role === 'ADMIN' && activeTab === 'admin_tasks' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Catálogo de Tareas Periódicas</h2>
                <p className="text-xs text-slate-500">Se generan automáticamente al iniciar cada turno según su calendario</p>
              </div>
              <button
                onClick={() =>
                  setEditingTemplate({
                    title: '',
                    description: '',
                    category: 'Operativa',
                    frequency: 'DAILY',
                    scheduleConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
                    shiftIds: [shifts[0]?.id || 'shift-morning'],
                    deadlineTime: '14:00',
                    priority: 'MEDIUM',
                    requiresAdminReview: false,
                    active: true
                  })
                }
                className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nueva Tarea Maestra
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200">
              {templates.map((tpl) => (
                <div key={tpl.id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{tpl.title}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {tpl.frequency}
                      </span>
                      {!tpl.active && (
                        <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[11px] font-bold">
                          Desactivada
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">{tpl.description}</p>
                    <div className="text-xs text-slate-500">
                      Turnos: {tpl.shiftIds.map((sid) => shifts.find((s) => s.id === sid)?.name).filter(Boolean).join(', ')} • Límite: {tpl.deadlineTime || 'Sin límite'}
                    </div>
                  </div>
                  <button
                    onClick={() => setEditingTemplate(tpl)}
                    className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-xs font-bold cursor-pointer"
                  >
                    Editar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GESTIÓN DE TURNOS */}
        {currentUser.role === 'ADMIN' && activeTab === 'admin_shifts' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Configuración de Turnos</h2>
                <p className="text-xs text-slate-500">Soporte nativo para turnos nocturnos que atraviesan la medianoche</p>
              </div>
              <button
                onClick={() =>
                  setEditingShift({
                    name: '',
                    startTime: '08:00',
                    endTime: '16:00',
                    assignedUserIds: []
                  })
                }
                className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nuevo Turno
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {shifts.map((s) => {
                const dur = calculateShiftDuration(s.startTime, s.endTime);
                return (
                  <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-base text-slate-900">{s.name}</h3>
                      <button
                        onClick={() => setEditingShift(s)}
                        className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-sm font-semibold text-slate-700">
                      {s.startTime} — {s.endTime} ({dur.formatted})
                    </div>
                    {s.crossesMidnight && (
                      <span className="inline-block px-2.5 py-0.5 rounded bg-indigo-100 text-indigo-800 text-xs font-bold">
                        Cruza medianoche
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* GESTIÓN DE USUARIOS Y ASIGNACIÓN DE PINS */}
        {currentUser.role === 'ADMIN' && activeTab === 'admin_users' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Usuarios y Códigos PIN de Acceso</h2>
                <p className="text-xs text-slate-500">Define los usuarios del desplegable inicial y asigna un PIN personal a cada uno</p>
              </div>
              <button
                onClick={() =>
                  setEditingUser({
                    name: '',
                    email: '',
                    pin: '',
                    role: 'RECEPTIONIST',
                    department: 'Recepción',
                    active: true
                  })
                }
                className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nuevo Usuario con PIN
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200">
              {users.map((u) => (
                <div key={u.id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs ${
                        u.role === 'ADMIN' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-white'
                      }`}
                    >
                      {u.avatar}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-900 flex items-center gap-2 flex-wrap">
                        {u.name}
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            u.role === 'ADMIN' ? 'bg-amber-100 text-amber-900' : 'bg-sky-100 text-sky-900'
                          }`}
                        >
                          {u.role === 'ADMIN' ? 'Administración' : 'Recepción'}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-mono font-bold">
                          <KeyRound className="w-3 h-3 text-slate-500" />
                          PIN: {u.pin}
                        </span>
                        {!u.active && (
                          <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-bold">
                            Inactivo
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">{u.email} • {u.department}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => setEditingUser(u)}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-xs font-bold cursor-pointer"
                  >
                    Editar / Cambiar PIN
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AUDITORÍA DEL SISTEMA */}
        {currentUser.role === 'ADMIN' && activeTab === 'admin_audit' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Bitácora de Auditoría del Sistema</h3>
              <p className="text-xs text-slate-500">Registro cronológico de inicios, cierres, traspasos y cambios administrativos</p>
            </div>
            <div className="divide-y divide-slate-200 max-h-[600px] overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3.5 px-5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900">{log.userName}</span>{' '}
                    <span className="text-slate-500">[{log.action}]</span> —{' '}
                    <span className="font-semibold text-slate-800">{log.entity}:</span>{' '}
                    <span className="text-slate-600">{log.details}</span>
                  </div>
                  <span className="text-slate-400 shrink-0">{log.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* ==================================================================== */}
      {/* MODALES OPERATIVOS Y DE ADMINISTRACIÓN                               */}
      {/* ==================================================================== */}

      {selectedTaskModal && (
        <TaskManageModal
          task={selectedTaskModal}
          onClose={() => setSelectedTaskModal(null)}
          onUpdateStatus={(newStatus, comment, blockReason) => {
            handleUpdateTaskStatus(selectedTaskModal.id, newStatus, comment, blockReason);
            setSelectedTaskModal(null);
          }}
        />
      )}

      {/* MODAL DE CIERRE OBLIGATORIO DE TURNO CON OPCIÓN DE EXPORTAR PDF */}
      {isClosingShiftModal && activeShiftSession && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">Cierre Obligatorio — {activeShiftSession.shiftName}</h3>
                <p className="text-xs text-slate-400">Se generará el acta de cierre con las tareas realizadas y se transferirán los pendientes</p>
              </div>
              <button onClick={() => setIsClosingShiftModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {/* Resumen previo de lo que hizo en el turno */}
              <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-center text-xs">
                <div>
                  <div className="text-lg font-extrabold text-emerald-700">
                    {myShiftTasks.filter((t) => t.status === 'COMPLETED' || t.status === 'PENDING_REVIEW').length}
                  </div>
                  <div className="text-slate-500 font-semibold">Tareas Completadas</div>
                </div>
                <div>
                  <div className="text-lg font-extrabold text-amber-700">
                    {myShiftTasks.filter((t) => t.status !== 'COMPLETED' && t.status !== 'PENDING_REVIEW').length}
                  </div>
                  <div className="text-slate-500 font-semibold">Pendientes a Transferir</div>
                </div>
                <div>
                  <div className="text-lg font-extrabold text-slate-900">
                    {myShiftTasks.length > 0
                      ? Math.round(
                          (myShiftTasks.filter((t) => t.status === 'COMPLETED' || t.status === 'PENDING_REVIEW').length /
                            myShiftTasks.length) *
                            100
                        )
                      : 100}
                    %
                  </div>
                  <div className="text-slate-500 font-semibold">Cumplimiento</div>
                </div>
              </div>

              {myShiftTasks.filter((t) => t.status !== 'COMPLETED' && t.status !== 'PENDING_REVIEW').length === 0 ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm text-emerald-900 font-medium">
                  ¡Todas las tareas del turno están completadas! No quedan pendientes por transferir.
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 p-3 rounded-xl">
                    Debes justificar el motivo por el que cada una de las siguientes tareas queda pendiente antes de cerrar turno:
                  </p>
                  {myShiftTasks
                    .filter((t) => t.status !== 'COMPLETED' && t.status !== 'PENDING_REVIEW')
                    .map((t) => (
                      <div key={t.id} className="border border-slate-200 rounded-xl p-3.5 space-y-2">
                        <div className="font-bold text-sm text-slate-900">{t.title}</div>
                        <select
                          value={closeShiftJustifications[t.id]?.reason || ''}
                          onChange={(e) =>
                            setCloseShiftJustifications((prev) => ({
                              ...prev,
                              [t.id]: { ...prev[t.id], reason: e.target.value }
                            }))
                          }
                          className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                        >
                          <option value="">-- Selecciona motivo obligatorio --</option>
                          {PENDING_REASONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Comentario explicativo para el siguiente turno (opcional)..."
                          value={closeShiftJustifications[t.id]?.note || ''}
                          onChange={(e) =>
                            setCloseShiftJustifications((prev) => ({
                              ...prev,
                              [t.id]: { ...prev[t.id], note: e.target.value }
                            }))
                          }
                          className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                        />
                      </div>
                    ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Observaciones generales del turno para el relevo
                </label>
                <textarea
                  rows={3}
                  value={closeShiftGeneralNotes}
                  onChange={(e) => setCloseShiftGeneralNotes(e.target.value)}
                  placeholder="Incidencias generales, notas de clientes VIP, novedades de caja..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-100 border border-slate-200 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={autoExportPdfOnClose}
                  onChange={(e) => setAutoExportPdfOnClose(e.target.checked)}
                />
                <Printer className="w-4 h-4 text-slate-700" />
                <span className="font-bold text-slate-800">
                  Exportar automáticamente el Acta de Cierre en PDF al confirmar
                </span>
              </label>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setIsClosingShiftModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmCloseShift}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-amber-400" />
                Confirmar Cierre y Generar PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE VISTA PREVIA DE ACTA DE CIERRE CON BOTÓN EXPORTAR PDF */}
      {viewingReportModal && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">Acta Inmutable de Cierre de Turno</h3>
                <p className="text-xs text-slate-400">
                  {viewingReportModal.date} • {viewingReportModal.shiftName}
                </p>
              </div>
              <button onClick={() => setViewingReportModal(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-500">Responsable:</span>{' '}
                  <strong>{viewingReportModal.userName}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Cumplimiento:</span>{' '}
                  <strong>{viewingReportModal.complianceRate}%</strong>
                </div>
                <div>
                  <span className="text-slate-500">Completadas:</span>{' '}
                  <strong>{viewingReportModal.completedCount}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Transferidas:</span>{' '}
                  <strong>{viewingReportModal.pendingTransferredCount}</strong>
                </div>
              </div>

              <div>
                <div className="font-bold text-slate-800 mb-1">Observaciones Generales:</div>
                <p className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-700">
                  {viewingReportModal.generalNotes}
                </p>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-slate-800">Detalle de Tareas del Turno:</div>
                {(viewingReportModal.taskSnapshots || []).map((snap, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-slate-900">{snap.title}</div>
                      <div className="text-slate-500">
                        {snap.origin} {snap.reason ? `• Motivo: ${snap.reason}` : ''}
                      </div>
                    </div>
                    <span
                      className={`font-bold px-2 py-0.5 rounded ${
                        snap.status === 'COMPLETED' || snap.status === 'PENDING_REVIEW'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {snap.status === 'COMPLETED' ? 'Completada' : snap.status === 'PENDING_REVIEW' ? 'Pend. Validación' : 'Transferida'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center gap-2">
              <button
                onClick={() => exportShiftReportToPDF(viewingReportModal, tenantName)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Descargar / Imprimir PDF
              </button>
              <button
                onClick={() => setViewingReportModal(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Cerrar Acta
              </button>
            </div>
          </div>
        </div>
      )}

      {viewingTaskHistoryModal && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Historial y Trazabilidad de Tarea</h3>
              <button onClick={() => setViewingTaskHistoryModal(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div>
                <h4 className="font-bold text-sm text-slate-900">{viewingTaskHistoryModal.title}</h4>
                <p className="text-slate-600 mt-1">{viewingTaskHistoryModal.description}</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl space-y-1">
                <div><strong>Fecha original:</strong> {viewingTaskHistoryModal.originalDate}</div>
                <div><strong>Turno origen:</strong> {viewingTaskHistoryModal.originShiftName}</div>
                <div><strong>Responsable inicial:</strong> {viewingTaskHistoryModal.originUserName}</div>
                <div><strong>Total traspasos:</strong> {viewingTaskHistoryModal.transferCount}</div>
              </div>
              <div className="space-y-2">
                <div className="font-bold text-slate-800">Registro cronológico de eventos:</div>
                {viewingTaskHistoryModal.comments.length === 0 ? (
                  <p className="text-slate-500">Sin comentarios o traspasos registrados aún.</p>
                ) : (
                  viewingTaskHistoryModal.comments.map((c) => (
                    <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-slate-900">
                        {c.userName} ({c.shiftName}) — <span className="font-normal text-slate-500">{c.timestamp}</span>
                      </div>
                      <p className="text-slate-700 mt-1">{c.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setViewingTaskHistoryModal(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {editingTemplate && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveTemplate} className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">{editingTemplate.id ? 'Editar Tarea Maestra' : 'Nueva Tarea Maestra'}</h3>
              <button type="button" onClick={() => setEditingTemplate(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Nombre de la tarea</label>
                <input
                  required
                  value={editingTemplate.title}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, title: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Descripción e instrucciones</label>
                <textarea
                  rows={2}
                  value={editingTemplate.description}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, description: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Frecuencia</label>
                  <select
                    value={editingTemplate.frequency}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, frequency: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  >
                    <option value="DAILY">Diaria</option>
                    <option value="WEEKLY">Semanal</option>
                    <option value="BIWEEKLY">Quincenal</option>
                    <option value="ANNUAL">Anual</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Prioridad</label>
                  <select
                    value={editingTemplate.priority}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, priority: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  >
                    <option value="LOW">Normal</option>
                    <option value="MEDIUM">Media</option>
                    <option value="HIGH">Alta</option>
                    <option value="URGENT">Urgente</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Turnos asignados</label>
                <div className="flex flex-wrap gap-2">
                  {shifts.map((s) => {
                    const checked = editingTemplate.shiftIds.includes(s.id);
                    return (
                      <label key={s.id} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...editingTemplate.shiftIds, s.id]
                              : editingTemplate.shiftIds.filter((id) => id !== s.id);
                            setEditingTemplate({ ...editingTemplate, shiftIds: next });
                          }}
                        />
                        <span>{s.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingTemplate.active}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, active: e.target.checked })}
                />
                <span className="font-bold">Tarea activa</span>
              </label>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setEditingTemplate(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">
                Guardar Tarea
              </button>
            </div>
          </form>
        </div>
      )}

      {editingShift && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveShift} className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">{editingShift.id ? 'Editar Turno' : 'Nuevo Turno'}</h3>
              <button type="button" onClick={() => setEditingShift(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Nombre del turno</label>
                <input
                  required
                  value={editingShift.name}
                  onChange={(e) => setEditingShift({ ...editingShift, name: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Hora inicio</label>
                  <input
                    type="time"
                    required
                    value={editingShift.startTime}
                    onChange={(e) => setEditingShift({ ...editingShift, startTime: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Hora fin</label>
                  <input
                    type="time"
                    required
                    value={editingShift.endTime}
                    onChange={(e) => setEditingShift({ ...editingShift, endTime: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setEditingShift(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">
                Guardar Turno
              </button>
            </div>
          </form>
        </div>
      )}

      {editingUser && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveUser} className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">{editingUser.id ? 'Editar Usuario y PIN' : 'Nuevo Usuario con PIN'}</h3>
              <button type="button" onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Nombre completo</label>
                <input
                  required
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  placeholder="Ej. María García"
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-amber-800">Código PIN Asignado *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={editingUser.pin}
                    onChange={(e) => setEditingUser({ ...editingUser, pin: e.target.value })}
                    placeholder="Ej. 4589"
                    className="w-full p-2.5 rounded-xl border border-amber-400 bg-amber-50/40 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Rol</label>
                  <select
                    value={editingUser.role}
                    onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  >
                    <option value="RECEPTIONIST">Recepcionista</option>
                    <option value="ADMIN">Administración</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Departamento / Turno</label>
                  <input
                    value={editingUser.department}
                    onChange={(e) => setEditingUser({ ...editingUser, department: e.target.value })}
                    placeholder="Recepción - Mañana"
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Email (opcional)</label>
                  <input
                    type="email"
                    value={editingUser.email}
                    onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                    placeholder="empleado@hotel.com"
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingUser.active}
                  onChange={(e) => setEditingUser({ ...editingUser, active: e.target.checked })}
                />
                <span className="font-bold">Usuario activo en el desplegable de acceso</span>
              </label>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setEditingUser(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">
                Guardar Usuario y PIN
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 11. SUBCOMPONENTE MODAL PARA GESTIÓN DETALLADA DE TAREA EN RECEPCIÓN
// ============================================================================
function TaskManageModal({ task, onClose, onUpdateStatus }) {
  const [status, setStatus] = useState(task.status);
  const [comment, setComment] = useState('');
  const [blockReason, setBlockReason] = useState('Dependencia de terceros');

  return (
    <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
        <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
          <h3 className="text-base font-bold">Gestionar Tarea Operativa</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div>
            <h4 className="font-bold text-sm text-slate-900">{task.title}</h4>
            <p className="text-slate-600 mt-1">{task.description}</p>
          </div>

          <div>
            <label className="block font-bold mb-1">Estado de la tarea</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300"
            >
              <option value="PENDING">Pendiente</option>
              <option value="IN_PROGRESS">En curso</option>
              <option value="COMPLETED">Completada</option>
              <option value="BLOCKED">Bloqueada</option>
            </select>
          </div>

          {status === 'BLOCKED' && (
            <div>
              <label className="block font-bold mb-1 text-rose-700">Motivo del bloqueo</label>
              <select
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-rose-300 bg-rose-50"
              >
                {PENDING_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block font-bold mb-1">Añadir nota u observación</label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Escribe detalles sobre la gestión realizada o el motivo por el que queda pendiente..."
              className="w-full p-2.5 rounded-xl border border-slate-300"
            />
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer">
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
