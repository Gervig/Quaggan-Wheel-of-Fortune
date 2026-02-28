import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import facade from "../services/qwof/apiFacade";
import { useAuth } from "../context/AuthContext";

function AdminPage() {
  const { isLoggedIn, username } = useAuth();
  const navigate = useNavigate();
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/");
      return;
    }
    const allowed = facade.hasAnyRole(["ADMIN", "LEADER", "OFFICER"]);
    if (!allowed) {
      navigate("/");
    } else {
      setHasAccess(true);
    }
  }, [isLoggedIn, navigate]);

  if (!hasAccess) {
    return null;
  }

  return (
    <div className="register-route">
      <div className="register-route-inner">
        <div className="register-panel">
          <h2 className="register-title">Admin Page</h2>
          <p className="login-help-text">
            Welcome {username}, you have admin access.
          </p>
        </div>
      </div>
    </div>
  );
}

export default AdminPage;
