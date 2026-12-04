const styles = {
  "Due soon": "bg-amber-100 text-amber-800",
  Rejected: "bg-red-100 text-red-800",
  Paid: "bg-green-100 text-green-700",
  Partial: "bg-amber-100 text-amber-700",
  Overdue: "bg-red-100 text-red-700",
  Unpaid: "bg-gray-100 text-gray-700",
  Vacant: "bg-sky-100 text-sky-700",
  Occupied: "bg-indigo-100 text-indigo-700",
  Pending: "bg-yellow-100 text-yellow-700",
  Approved: "bg-emerald-100 text-emerald-800",
  "Additional Information Required": "bg-blue-100 text-blue-800",
  "In Progress": "bg-blue-100 text-blue-700",
  Resolved: "bg-green-100 text-green-700",
  Completed: "bg-green-100 text-green-700",
};

export default function StatusBadge({ status, size = "default" }) {
  return (
    <span
      className={`inline-flex max-w-full items-center rounded-full text-center font-semibold ${size === "large" ? "px-4 py-2 text-sm leading-6" : "px-2.5 py-1 text-xs leading-5"} ${
        styles[status] || "bg-gray-100 text-gray-700"
      }`}
    >
      {status}
    </span>
  );
}
