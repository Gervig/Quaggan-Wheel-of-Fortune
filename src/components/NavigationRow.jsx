import { Link } from "react-router-dom";

function NavigationRow() {
  return (
    <nav className="nav-row">
      <Link to="/" className="nav-link">
        Wheel
      </Link>
    </nav>
  );
}

export default NavigationRow;
