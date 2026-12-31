import { useState } from 'react'
import { DialogPanel } from '@/components/WindowsClient'
import { type VoiceSubchannel } from '../../data/socialMockData'

export function VoiceRoomPasswordDialog({ channel, onConfirm, onClose }: { channel: VoiceSubchannel; onConfirm: () => void; onClose: () => void }) {
  const [privateRoomPasswordInput, setPrivateRoomPasswordInput] = useState('')
  const [privateRoomPasswordError, setPrivateRoomPasswordError] = useState('')
  const confirmPrivateRoomPassword = () => {
    if (privateRoomPasswordInput !== channel.password) {
      setPrivateRoomPasswordError('房间密码错误，请重试')
      return
    }
    onConfirm()
  }
  return <DialogPanel overlayId="voice-private-room-password" title="输入房间密码" onClose={onClose} width={400} className="voice-private-room-password-dialog" footer={<><button type="button" className="client-button client-button--secondary" onClick={onClose}>取消</button><button type="button" className="client-button client-button--primary" onClick={confirmPrivateRoomPassword} disabled={privateRoomPasswordInput.length !== 4}>确定</button></>}>
      <label className="voice-private-room-password" aria-label={`房间密码，4位数字，${channel.name}`}>
        <span className="voice-private-room-password__slots" aria-hidden="true">{Array.from({ length: 4 }, (_, index) => <span className={`voice-private-room-password__slot${Math.min(privateRoomPasswordInput.length, 3) === index ? ' is-current' : ''}`} key={index}>{privateRoomPasswordInput[index] ?? ''}{privateRoomPasswordInput.length === index && <i />}</span>)}</span>
        <input autoFocus type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" maxLength={4} value={privateRoomPasswordInput} onChange={(event) => { setPrivateRoomPasswordInput(event.target.value.replace(/\D/g, '').slice(0, 4)); setPrivateRoomPasswordError('') }} onKeyDown={(event) => { if (event.key === 'Enter' && privateRoomPasswordInput.length === 4) confirmPrivateRoomPassword() }} aria-label="输入4位房间密码" aria-invalid={Boolean(privateRoomPasswordError)} aria-describedby={privateRoomPasswordError ? 'voice-private-room-password-error' : undefined} />
      </label>
      {privateRoomPasswordError && <p id="voice-private-room-password-error" className="voice-private-room-password-error" role="alert">{privateRoomPasswordError}</p>}
    </DialogPanel>
}
