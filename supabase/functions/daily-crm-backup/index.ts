import { adminCorsHeaders } from '../_shared/cors.ts';
import { backupCronAuthorized } from './auth.ts';
import { runFullBackup, type BackupIO } from './backupCore.ts';
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";


// Helper to convert array to CSV
function arrayToCSV(data: Record<string, unknown>[], columns: string[]): string {
  if (data.length === 0) return columns.join(',') + '\n';
  
  const header = columns.join(',');
  const rows = data.map(row => 
    columns.map(col => {
      const value = row[col];
      if (value === null || value === undefined) return '';
      let str = String(value);
      // Neutraliza fórmulas de planilha vindas de textos digitados (o CRM guarda o original).
      if (typeof value === 'string' && /^[=+\-@\t\r]/.test(str)) str = `'${str}`;
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    }).join(',')
  );
  
  return [header, ...rows].join('\n');
}

// Format date for Brazil timezone (YYYY-MM-DD)
function getBrazilDate(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const get = (t: string) => parts.find(p => p.type === t)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

// Format file size
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Send email notification using Resend API directly
async function sendEmailNotification(
  result: {
    date: string;
    files: {
      leads: { name: string; rows: number; size: number };
      interacoes: { name: string; rows: number; size: number };
    };
    signedUrls?: { leads: string; interacoes: string };
  }
) {
  const resendApiKey = Deno.env.get('RESEND_API_KEY');
  const adminEmail = Deno.env.get('BACKUP_ADMIN_EMAIL');

  if (!resendApiKey || !adminEmail) {
    console.log('Email notification skipped: RESEND_API_KEY or BACKUP_ADMIN_EMAIL not configured');
    return { sent: false, reason: 'Not configured' };
  }

  const formattedDate = new Date(result.date + 'T12:00:00').toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .header h1 { margin: 0; font-size: 24px; }
        .header p { margin: 10px 0 0 0; opacity: 0.9; }
        .content { background: #f9f9f9; padding: 30px; border: 1px solid #eee; }
        .file-item { background: white; padding: 15px; border-radius: 8px; margin-bottom: 10px; border-left: 4px solid #4CAF50; }
        .file-name { font-weight: bold; color: #333; }
        .file-meta { color: #666; font-size: 13px; margin-top: 5px; }
        .download-btn { display: inline-block; background: #1a1a2e; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin-top: 10px; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; background: #f0f0f0; border-radius: 0 0 10px 10px; }
        .success-badge { display: inline-block; background: #4CAF50; color: white; padding: 5px 15px; border-radius: 20px; font-size: 14px; margin-top: 10px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🔒 EVO CRM - Backup Diário</h1>
          <p>${formattedDate}</p>
          <span class="success-badge">✓ Backup Concluído</span>
        </div>
        
        <div class="content">
          <h2 style="margin-top: 0;">Resumo do Backup</h2>
          
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <tr>
              <td style="padding: 15px; background: white; border-radius: 8px; text-align: center; width: 50%;">
                <div style="font-size: 32px; font-weight: bold; color: #1a1a2e;">${result.files.leads.rows}</div>
                <div style="color: #666; font-size: 14px;">Leads Exportados</div>
              </td>
              <td style="padding: 15px; background: white; border-radius: 8px; text-align: center; width: 50%;">
                <div style="font-size: 32px; font-weight: bold; color: #1a1a2e;">${result.files.interacoes.rows}</div>
                <div style="color: #666; font-size: 14px;">Interações Exportadas</div>
              </td>
            </tr>
          </table>
          
          <div style="margin: 25px 0;">
            <h3>📁 Arquivos Gerados</h3>
            
            <div class="file-item">
              <div class="file-name">📄 ${result.files.leads.name}</div>
              <div class="file-meta">
                ${result.files.leads.rows} registros • ${formatFileSize(result.files.leads.size)}
              </div>
              ${result.signedUrls?.leads ? `<a href="${result.signedUrls.leads}" class="download-btn">⬇️ Download Leads</a>` : ''}
            </div>
            
            <div class="file-item">
              <div class="file-name">📄 ${result.files.interacoes.name}</div>
              <div class="file-meta">
                ${result.files.interacoes.rows} registros • ${formatFileSize(result.files.interacoes.size)}
              </div>
              ${result.signedUrls?.interacoes ? `<a href="${result.signedUrls.interacoes}" class="download-btn">⬇️ Download Interações</a>` : ''}
            </div>
          </div>
          
          <p style="color: #666; font-size: 13px; margin-top: 25px;">
            ${result.signedUrls ? '⏰ Os links de download expiram em 24 horas.' : 'Acesse a página de Backups no CRM para baixar os arquivos.'}
          </p>
        </div>
        
        <div class="footer">
          <p>Este é um email automático do EVO CRM.</p>
          <p>Backup realizado em ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Recife' })}</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'EVO CRM <onboarding@resend.dev>',
        to: [adminEmail],
        subject: `✅ EVO CRM – Backup Diário ${formattedDate}`,
        html: emailHtml,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to send email');
    }

    console.log('Email sent successfully:', data);
    return { sent: true, response: data };
  } catch (error) {
    console.error('Failed to send email:', error);
    return { sent: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

function storageIO(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  supabaseUrl: string,
  serviceKey: string,
): BackupIO {
  const bucket = 'backups_crm_iron';
  return {
    async countRows(table) {
      const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
      if (error || count === null) throw new Error(`contagem indisponível (${error?.code ?? 'sem total'})`);
      return count;
    },
    async fetchPage(table, orderBy, from, to) {
      let q = supabase.from(table).select('*');
      for (const col of orderBy) q = q.order(col, { ascending: true });
      const { data, error } = await q.range(from, to);
      if (error) throw new Error(`leitura falhou (${error.code ?? 'erro'})`);
      return (data ?? []) as Record<string, unknown>[];
    },
    async upload(path, body, contentType) {
      const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType, upsert: true });
      if (error) throw new Error('gravação no armazenamento falhou');
    },
    async download(path) {
      const { data, error } = await supabase.storage.from(bucket).download(path);
      if (error || !data) throw new Error('releitura do arquivo falhou');
      return new Uint8Array(await data.arrayBuffer());
    },
    async listTables() {
      const res = await fetch(`${supabaseUrl}/rest/v1/`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, Accept: 'application/openapi+json' },
      });
      if (!res.ok) { await res.body?.cancel(); return null; }
      const spec = await res.json().catch(() => null);
      const defs = spec?.definitions;
      return defs && typeof defs === 'object' ? Object.keys(defs) : null;
    },
  };
}

function sortByCreatedDesc(rows: Record<string, unknown>[]) {
  return [...rows].sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')));
}

async function performBackup(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  supabaseUrl: string,
  serviceKey: string,
  dateStr: string,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const runStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const io = storageIO(supabase, supabaseUrl, serviceKey);
  const full = await runFullBackup(io, { date: dateStr, runStamp });

  const resumo = {
    status: full.status,
    manifesto: full.manifesto,
    tabelas: full.tabelas.length,
    tabelas_ok: full.tabelas.filter((t) => t.ok).length,
    total_registros: full.totalRegistros,
    verificacao_tabelas_novas: full.verificacaoTabelasNovas,
  };

  if (full.status !== 'concluido') {
    // Backup parcial nunca é informado como sucesso nem substitui as planilhas do dia.
    console.error(JSON.stringify({ backup_status: 'falhou', manifesto: full.manifesto, erros: full.erros.slice(0, 20) }));
    return { status: 500, body: { success: false, error: 'Backup incompleto: nenhuma planilha do dia foi gravada.', completo: { ...resumo, erros: full.erros.slice(0, 20) } } };
  }

  // Planilhas legadas (mesmos nomes e colunas), agora com todas as linhas.
  const leadsColumns = [
    'id', 'nome', 'email', 'telefone', 'origem', 'status_funil',
    'plano_escolhido', 'cadastrado_por', 'atendido_por', 'observacoes',
    'data_aula_experimental', 'ativo', 'user_id', 'created_by', 'created_at', 'updated_at'
  ];
  const interacoesColumns = [
    'id', 'lead_id', 'tipo', 'descricao', 'data_interacao',
    'data_experimental', 'hora_experimental', 'agendou_experimental',
    'confirmado', 'compareceu', 'reagendou', 'fechou_matricula',
    'plano_escolhido', 'valor_plano', 'responsavel_fechamento',
    'treinador_responsavel', 'treinador_experimental', 'origem_fechamento',
    'comissao_comercial', 'comissao_recepcao', 'comissao_cadastrador',
    'atendido_por', 'atendido_por_tipo', 'cadastrado_por', 'quem_agendou',
    'tipo_atendimento', 'data_fechamento', 'created_by', 'created_at'
  ];
  const leadsCSV = arrayToCSV(sortByCreatedDesc(full.leads), leadsColumns);
  const interacoesCSV = arrayToCSV(sortByCreatedDesc(full.interacoes), interacoesColumns);
  const leadsFileName = `${dateStr}_FULL_CRM_LEADS.csv`;
  const interacoesFileName = `${dateStr}_FULL_CRM_INTERACOES.csv`;
  await io.upload(leadsFileName, leadsCSV, 'text/csv');
  await io.upload(interacoesFileName, interacoesCSV, 'text/csv');
  console.log(JSON.stringify({ backup_status: 'concluido', manifesto: full.manifesto, tabelas: resumo.tabelas, registros: resumo.total_registros }));

  const { data: leadsSignedUrl } = await supabase.storage.from('backups_crm_iron').createSignedUrl(leadsFileName, 86400);
  const { data: interacoesSignedUrl } = await supabase.storage.from('backups_crm_iron').createSignedUrl(interacoesFileName, 86400);

  const result = {
    success: true,
    date: dateStr,
    files: {
      leads: { name: leadsFileName, rows: full.leads.length, size: leadsCSV.length },
      interacoes: { name: interacoesFileName, rows: full.interacoes.length, size: interacoesCSV.length },
    },
    signedUrls: {
      leads: leadsSignedUrl?.signedUrl || '',
      interacoes: interacoesSignedUrl?.signedUrl || '',
    },
    completo: resumo,
    timestamp: new Date().toISOString(),
  };

  const emailResult = await sendEmailNotification(result);
  console.log('Email notification result:', emailResult);
  return { status: 200, body: { ...result, emailNotification: emailResult } };
}

serve(async (req) => {
  const corsHeaders = adminCorsHeaders(req);
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Create client with service role for data access
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // ===========================================
    // SECURITY: Authorization checks
    // ===========================================
    const authHeader = req.headers.get('Authorization');
    
    let isAuthorized = false;
    let authMethod = '';
    
    // AUTH METHOD 1: Cron job with secret header
    // Used for scheduled backups via pg_cron
    if (await backupCronAuthorized(req)) {
      console.log('Authorized via cron secret');
      isAuthorized = true;
      authMethod = 'cron_secret';
    }
    
    // AUTH METHOD 2: Admin user with valid JWT
    // Used for manual backup triggers from admin users
    if (!isAuthorized && authHeader) {
      const token = authHeader.replace('Bearer ', '');
      
      // Skip anon key - we need a real user JWT for admin check
      const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
      if (token && token !== anonKey) {
        const { data: { user }, error: userError } = await supabase.auth.getUser(token);
        
        if (userError) {
          console.log('JWT validation failed:', userError.message);
        } else if (user) {
          // Check if user has admin role
          const { data: isAdmin, error: roleError } = await supabase.rpc('seguranca_admin_geral', { _uid: user.id });
          
          if (roleError) {
            console.log('Role check failed:', roleError.message);
          } else if (isAdmin) {
            console.log(`Authorized via admin user: ${user.id}`);
            isAuthorized = true;
            authMethod = 'admin_jwt';
          } else {
            console.log(`User ${user.id} is not an admin - access denied`);
          }
        }
      }
    }
    
    // DENY ACCESS if neither auth method succeeded
    if (!isAuthorized) {
      console.log('Unauthorized backup attempt - no valid credentials');
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Unauthorized - Admin access or valid cron secret required' 
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    console.log(`Backup authorized via: ${authMethod}`);

    const dateStr = getBrazilDate();
    console.log(`Starting backup for date: ${dateStr}`);

    const job = performBackup(supabase, supabaseUrl, supabaseServiceKey, dateStr);

    // O agendamento encerra a espera em 5s; a cópia completa continua em segundo plano.
    // deno-lint-ignore no-explicit-any
    const edgeRuntime = (globalThis as any).EdgeRuntime;
    if (authMethod === 'cron_secret' && edgeRuntime?.waitUntil) {
      edgeRuntime.waitUntil(job.catch((e: unknown) => console.error('Backup error:', e)));
      return new Response(JSON.stringify({ success: false, accepted: true, date: dateStr }), {
        status: 202,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const outcome = await job;
    return new Response(JSON.stringify(outcome.body), {
      status: outcome.status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Backup error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: 'Erro interno ao processar a solicitação.' 
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
