import { Link } from "react-router-dom";
import PageWrapper from "../components/layout/PageWrapper";

export default function NotFoundPage() {
  return (
    <PageWrapper>
      <div className="not-found">
        <h1>404</h1>
        <p>Page not found</p>
        <Link to="/" className="btn-primary" style={{ width: "auto", padding: "10px 24px", textDecoration: "none" }}>
          Go to Dashboard
        </Link>
      </div>
    </PageWrapper>
  );
}
