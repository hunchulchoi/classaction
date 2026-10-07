'use client'

import React from 'react'

export function DemoLoginButton() {
  return (
    <div
      style={{
        marginTop: '1.25rem',
        marginBottom: '1rem',
        padding: '1rem',
        background: '#f0f7ff',
        border: '1px solid #b8daff',
        borderRadius: '6px',
        textAlign: 'center',
      }}
    >
      <div style={{ margin: '0 0 0.375rem 0', fontSize: '0.875rem', fontWeight: 700, color: '#004085' }}>
        ⚡ 위시켓 지원 검토용 데모 관리자
      </div>
      <div style={{ margin: '0 0 0.75rem 0', fontSize: '0.75rem', color: '#495057' }}>
        버튼을 누르면 데모 관리자 계정으로 즉시 로그인됩니다.
      </div>
      <a
        href="/api/demo-login"
        style={{
          display: 'block',
          width: '100%',
          boxSizing: 'border-box',
          padding: '0.625rem 1rem',
          background: '#0056b3',
          color: '#ffffff',
          fontWeight: 600,
          borderRadius: '4px',
          textDecoration: 'none',
          fontSize: '0.875rem',
        }}
      >
        데모 관리자 원클릭 로그인
      </a>
      <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#6c757d' }}>
        계정: <strong>demo@jihyanglaw.com</strong> / 암호: <strong>JihyangDemo2026!</strong>
      </div>
    </div>
  )
}
