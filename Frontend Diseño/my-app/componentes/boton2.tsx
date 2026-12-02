


type Props = {
  texto: string;
  onClick?: () => void;
  padding?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  color: string;
};


export default function Boton2({texto, onClick, padding, type = "button", color="#233622", disabled = false}: Props) {
  return (
    <button type={type} onClick={onClick} disabled={disabled}
    style={{
        padding: padding || "10px 20px",
        background: disabled ? "#7a8378" : color,
        color: "white",
        border: "none",
        borderRadius: "6px",
        cursor: disabled ? "not-allowed" : "pointer"
      }}>
      {texto}
    </button>
  );
}

