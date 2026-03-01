import loadingGif from "../images/iQ-AnnimatedLogo-CrafterofCute.gif";

function Spinner() {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "24px 0",
      }}
    >
      <img src={loadingGif} alt="Loading..." width="100" />
    </div>
  );
}

export default Spinner;
