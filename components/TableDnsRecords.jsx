import ButtonCopy from "@/components/ButtonCopy";

// An MX record's value comes as "10 feedback-smtp.…": most DNS providers ask for the priority and the mail server in
// separate boxes, so they show, and copy, apart.
function splitMx(record) {
	const match = record.type === "MX" ? /^(\d+)\s+(\S+)$/.exec(record.value ?? "") : null;
	return match ? { priority: match[1], server: match[2] } : null;
}

// The host column fits ps1._domainkey on a 375 px phone; values get cut first, and their button copies them whole.
export default function TableDnsRecords({ records }) {
	return (
		<div className="overflow-x-auto rounded-lg shadow-border">
			<table className="w-full text-sm">
				<thead>
					<tr className="text-left text-xs text-muted-foreground">
						<th className="w-16 py-2 pl-3 font-normal">Type</th>
						<th className="w-[46%] py-2 pr-2 font-normal">Host</th>
						<th className="py-2 pr-3 font-normal">Value</th>
					</tr>
				</thead>
				<tbody className="divide-y divide-border/60 border-t border-border/60">
					{records.map((record) => (
						<tr key={`${record.type}-${record.name}-${record.value}`}>
							<td className="py-2 pl-3 align-middle font-mono text-xs text-muted-foreground">{record.type}</td>
							<td className="max-w-0 py-2 pr-2 align-middle">
								<div className="flex items-center gap-1">
									<span className="truncate font-mono text-xs">{record.host}</span>
									<ButtonCopy value={record.host} label="Copy host" />
								</div>
							</td>
							<td className="max-w-0 py-2 pr-3 align-middle">
								{splitMx(record) ? (
									<div className="flex flex-col gap-0.5">
										<div className="flex items-center gap-1">
											<span className="truncate font-mono text-xs">{splitMx(record).server}</span>
											<ButtonCopy value={splitMx(record).server} label="Copy mail server" />
										</div>
										<span className="text-xs text-muted-foreground">
											Mail server. Priority: <span className="font-mono text-foreground">{splitMx(record).priority}</span>
										</span>
									</div>
								) : (
									<div className="flex items-center gap-1">
										<span className="truncate font-mono text-xs">{record.value}</span>
										<ButtonCopy value={record.value} label="Copy value" />
									</div>
								)}
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
