
import React, { useState } from 'react';
import { supabase } from './supabase.js';

export default function Cliente() {
  const [modo, setModo] = useState('entrar');
  const [nome, setNome] = useState('');
  const [nascimento, setNascimento] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [logado, setLogado] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setMensagem('');
    setCarregando(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha
    });

    setCarregando(false);

    if (error) {
      setMensagem('Não foi possível entrar: ' + error.message);
      return;
    }

    setLogado(true);
  }

  async function cadastrar(e) {
    e.preventDefault();
    setMensagem('');
    setCarregando(true);

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: {
        data: {
          full_name: nome.trim(),
          birth_date: nascimento,
          phone: telefone.trim()
        }
      }
    });

    setCarregando(false);

    if (error) {
      setMensagem('Erro no cadastro: ' + error.message);
      return;
    }

    if (data.session) {
      setLogado(true);
      setMensagem('Conta criada com sucesso!');
    } else {
      setMensagem('Cadastro realizado! Confira seu e-mail para confirmar a conta antes de entrar.');
    }
  }

  async function sair() {
    await supabase.auth.signOut();
    setLogado(false);
    setSenha('');
    setMensagem('');
  }

  if (logado) {
  return (
    <main style={estilo.fundo}>
      <section style={estilo.cartao}>
        <h1 style={estilo.titulo}>BARBEARIA SANTOS</h1>

        <h2>Bem-vindo à sua área!</h2>

        <p>Olá! Que bom ter você aqui.</p>

        <button
          style={estilo.botao}
          onClick={() => setMensagem('Em breve você poderá escolher seu serviço e horário.')}
        >
          Agendar horário
        </button>

        <button
          style={estilo.botaoSecundario}
          onClick={() => setMensagem('Seus agendamentos aparecerão aqui.')}
        >
          Meus agendamentos
        </button>

        {mensagem && <p style={estilo.mensagem}>{mensagem}</p>}

        <button style={estilo.botao} onClick={sair}>
          Sair da conta
        </button>
      </section>
    </main>
  );
}

  return (
    <main style={estilo.fundo}>
      <section style={estilo.cartao}>
        <h1 style={estilo.titulo}>BARBEARIA SANTOS</h1>
        <h2>{modo === 'entrar' ? 'Área do Cliente' : 'Criar minha conta'}</h2>
        <p>Agende seu horário com facilidade.</p>

        <div style={estilo.opcoes}>
          <button style={estilo.botaoSecundario} onClick={() => {setModo('entrar');setMensagem('');}}>
            Entrar
          </button>
          <button style={estilo.botaoSecundario} onClick={() => {setModo('cadastrar');setMensagem('');}}>
            Criar conta
          </button>
        </div>

        <form onSubmit={modo === 'entrar' ? entrar : cadastrar}>
          {modo === 'cadastrar' && (
            <>
              <label style={estilo.label}>Nome completo</label>
              <input style={estilo.input} required value={nome} onChange={e => setNome(e.target.value)} />

              <label style={estilo.label}>Data de nascimento</label>
              <input style={estilo.input} type="date" required value={nascimento} onChange={e => setNascimento(e.target.value)} />

              <label style={estilo.label}>WhatsApp</label>
              <input style={estilo.input} type="tel" required value={telefone} onChange={e => setTelefone(e.target.value)} placeholder="(85) 99999-9999" />
            </>
          )}

          <label style={estilo.label}>E-mail</label>
          <input style={estilo.input} type="email" required value={email} onChange={e => setEmail(e.target.value)} />

          <label style={estilo.label}>Senha</label>
          <input style={estilo.input} type="password" required minLength={6} value={senha} onChange={e => setSenha(e.target.value)} />

          {mensagem && <p style={estilo.mensagem}>{mensagem}</p>}

          <button style={estilo.botao} type="submit" disabled={carregando}>
            {carregando ? 'Aguarde...' : modo === 'entrar' ? 'Entrar na minha conta' : 'Cadastrar'}
          </button>
        </form>
      </section>
    </main>
  );
}

const estilo = {
  fundo: {
    minHeight: '100vh',
    background: '#111',
    display: 'grid',
    placeItems: 'center',
    padding: 20
  },
  cartao: {
    background: '#fff',
    padding: 28,
    borderRadius: 16,
    width: '100%',
    maxWidth: 390,
    boxSizing: 'border-box'
  },
  titulo: {
    textAlign: 'center',
    color: '#b58a45',
    letterSpacing: 2
  },
  opcoes: {
    display: 'flex',
    gap: 10,
    margin: '20px 0'
  },
  botaoSecundario: {
    flex: 1,
    padding: 12,
    border: '1px solid #b58a45',
    borderRadius: 8,
    background: '#fff'
  },
  label: {
    display: 'block',
    marginTop: 14,
    fontWeight: 'bold'
  },
  input: {
    width: '100%',
    padding: 12,
    marginTop: 6,
    boxSizing: 'border-box',
    border: '1px solid #ccc',
    borderRadius: 8
  },
  botao: {
    width: '100%',
    padding: 14,
    marginTop: 20,
    background: '#b58a45',
    color: '#fff',
    border: 0,
    borderRadius: 8
  },
  mensagem: {
    color: '#a05b20',
    fontSize: 14
  }
};
