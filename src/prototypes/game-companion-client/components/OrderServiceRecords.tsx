export type OrderServiceRecord = {
  id: string
  companionName: string
  companionId: string
  startAt: string | null
  endAt: string | null
}

export function OrderServiceRecords({ records }: { records: OrderServiceRecord[] }) {
  return <section className="order-detail-section order-detail-time-section">
    <div className="order-detail-section__heading"><span className="client-eyebrow">服务记录</span></div>
    {records.length === 0 ? <p className="order-detail-empty-record">暂无服务记录</p> : <table className="order-service-table">
      <thead><tr><th scope="col">陪玩</th><th scope="col">开始时间</th><th scope="col">结束时间</th></tr></thead>
      <tbody>{records.map(record => <tr key={record.id}><td><span>{record.companionName}</span><small>{record.companionId}</small></td><td>{record.startAt ?? '待开始'}</td><td>{record.endAt ?? '待结束'}</td></tr>)}</tbody>
    </table>}
  </section>
}
