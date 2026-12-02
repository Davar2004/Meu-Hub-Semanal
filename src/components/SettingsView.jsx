import React, { useState } from 'react';
import { Smartphone, Copy, Check, ExternalLink, Sparkles, Sun, Moon, LogOut } from 'lucide-react';
import { SUPABASE_URL } from '../lib/supabase';

export default function SettingsView({ settings, userEmail, onUpdateSettings, onSignOut }) {
  const [copied, setCopied] = useState('');
  const [pomo, setPomo] = useState(settings?.pomodoro_minutes || 25);
  const [brk, setBrk] = useState(settings?.short_break_minutes || 5);

  const widgetToken = settings?.widget_token || '';
  const widgetUrl = `${window.location.origin}/widget?token=${widgetToken}`;
  const rpcEndpoint = `${SUPABASE_URL}/rest/v1/rpc/get_widget_summary`;

  const copyText = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  };

  const mcpSnippet = JSON.stringify(
    {
      mcpServers: {
        supabase: {
          command: 'npx',
          args: ['-y', '@supabase/mcp-server-supabase@latest', '--project-ref=mhgjpamsazrqivzotutq'],
          env: {
            SUPABASE_ACCESS_TOKEN: 'COLOQUE_SEU_PERSONAL_ACCESS_TOKEN_DO_SUPABASE'
          }
        }
      }
    },
    null,
    2
  );

  return (
    <div className="space-y-4 max-w-3xl">
      {/* Preferências gerais */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold">Conta & Preferências</h3>
            <p className="text-xs text-slate-400">Conectado como {userEmail}</p>
          </div>
          <button
            onClick={onSignOut}
            className="px-3 py-2 rounded-xl bg-rose-500/10 text-rose-500 text-xs font-bold flex items-center gap-1.5 hover:bg-rose-500/20"
          >
            <LogOut className="w-3.5 h-3.5" /> Sair
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-sm font-medium">Tema do Aplicativo</span>
          <div className="flex gap-2">
            <button
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                settings?.theme === 'light' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
              }`}
            >
              <Sun className="w-3.5 h-3.5" /> Claro
            </button>
            <button
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                settings?.theme !== 'light' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Escuro
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-sm font-medium">Duração do Pomodoro (min)</span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={5}
              max={90}
              value={pomo}
              onChange={(e) => setPomo(e.target.value)}
              className="w-16 rounded-xl bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 text-sm text-center"
            />
            <span className="text-xs text-slate-400">Pausa:</span>
            <input
              type="number"
              min={1}
              max={30}
              value={brk}
              onChange={(e) => setBrk(e.target.value)}
              className="w-16 rounded-xl bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 text-sm text-center"
            />
            <button
              onClick={() =>
                onUpdateSettings({
                  pomodoro_minutes: Number(pomo) || 25,
                  short_break_minutes: Number(brk) || 5
                })
              }
              className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
            >
              Salvar
            </button>
          </div>
        </div>
      </div>

      {/* Widget Android */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold">
          <Smartphone className="w-4 h-4 text-emerald-500" /> Widget para Tela Inicial do Android
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Use o link privado abaixo em um app de Web Widget no Android (como <strong>Widgetify</strong>,{' '}
          <strong>Web Widget</strong> ou <strong>Hermit</strong>) para mostrar seu treino do dia, hábitos e pendências ao vivo na tela inicial sem precisar refazer login.
        </p>

        <div className="flex gap-2">
          <input
            readOnly
            value={widgetUrl}
            className="flex-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-mono"
          />
          <button
            onClick={() => copyText('widget', widgetUrl)}
            className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1"
          >
            {copied === 'widget' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            Copiar
          </button>
          <a
            href={widgetUrl}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center gap-1"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Testar
          </a>
        </div>

        <details className="text-xs text-slate-400 pt-1">
          <summary className="cursor-pointer font-semibold text-slate-500 dark:text-slate-300">
            Avançado: Endpoint JSON para KWGT
          </summary>
          <div className="mt-2 p-3 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono text-[11px] break-all space-y-1">
            <div><strong>POST</strong> {rpcEndpoint}</div>
            <div><strong>Body:</strong> {`{"p_token": "${widgetToken}"}`}</div>
          </div>
        </details>
      </div>

      {/* Integração com Claude via MCP */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold">
            <Sparkles className="w-4 h-4 text-amber-500" /> Conectar este Hub ao Claude (MCP)
          </div>
          <button
            onClick={() => copyText('mcp', mcpSnippet)}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center gap-1"
          >
            {copied === 'mcp' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            Copiar JSON
          </button>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Gere um Personal Access Token em <strong>supabase.com/dashboard/account/tokens</strong> e adicione o bloco abaixo no arquivo de configuração do Claude Desktop / Claude Code. Assim o Claude lê e edita diretamente suas tarefas, projetos e treinos.
        </p>
        <pre className="p-3 rounded-xl bg-slate-950 text-slate-200 text-[11px] overflow-x-auto">
          {mcpSnippet}
        </pre>
      </div>
    </div>
  );
}
