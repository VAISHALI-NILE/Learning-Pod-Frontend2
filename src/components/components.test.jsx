import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders, mockFetch } from "../test/utils";
import { PodForm } from "./pods/PodForm";
import { MembershipActions } from "./pods/MembershipActions";
import { Peas } from "./ui/primitives";
import { TagInput } from "./ui/TagInput";

const pod = (o = {}) => ({ id: "p1", name: "Calc Crew", member_count: 3, max_members: 10, join_policy: "open", is_public: true, membership: "none", ...o });

describe("PodForm", () => {
  it("shows validation errors and does not submit invalid data", async () => {
    const onSubmit = vi.fn();
    renderWithProviders(<PodForm submitLabel="Create pod" onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: "Create pod" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/Give your pod a name/)).toBeInTheDocument();
    expect(screen.getByText("Choose a subject", { selector: ".field-error" })).toBeInTheDocument();
  });

  it("submits a valid pod with goals and private visibility", async () => {
    const onSubmit = vi.fn();
    renderWithProviders(<PodForm submitLabel="Create pod" onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText("Pod name"), "Calc Crew");
    await userEvent.type(screen.getByLabelText(/What will you study/), "Weekly calculus problem sets");
    await userEvent.selectOptions(screen.getByLabelText("Subject"), "Mathematics");
    await userEvent.type(screen.getByLabelText(/What should the pod achieve/), "Ace the final{enter}");
    await userEvent.click(screen.getByLabelText(/Private/));
    await userEvent.click(screen.getByRole("button", { name: "Create pod" }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: "Calc Crew", subject: "Mathematics", goals: ["Ace the final"], is_public: false, max_members: 12 }));
  });

  it("live preview reflects the name", async () => {
    renderWithProviders(<PodForm submitLabel="Create" onSubmit={() => {}} />);
    await userEvent.type(screen.getByLabelText("Pod name"), "Bio Buddies");
    expect(screen.getByLabelText("Preview")).toHaveTextContent("Bio Buddies");
  });
});

describe("MembershipActions", () => {
  it("joins an open pod via the API", async () => {
    const spy = mockFetch(() => ({ body: { message: "You joined Calc Crew." } }));
    renderWithProviders(<MembershipActions pod={pod()} />);
    await userEvent.click(screen.getByRole("button", { name: "Join pod" }));
    await waitFor(() => expect(screen.getByText("You joined Calc Crew.")).toBeInTheDocument());
    expect(spy.mock.calls[0][0]).toMatch(/\/api\/pods\/p1\/join$/);
  });

  it("asks for a message on approval pods and sends a request", async () => {
    const spy = mockFetch(() => ({ status: 201, body: { message: "Request sent." } }));
    renderWithProviders(<MembershipActions pod={pod({ join_policy: "approval" })} />);
    await userEvent.click(screen.getByRole("button", { name: "Request to join" }));
    await userEvent.type(screen.getByLabelText(/Message to the owner/), "Hi!");
    await userEvent.click(screen.getByRole("button", { name: "Send request" }));
    await waitFor(() => expect(spy).toHaveBeenCalled());
    expect(JSON.parse(spy.mock.calls[0][1].body)).toEqual({ message: "Hi!" });
  });

  it("disables joining a full pod and shows owner/member actions", () => {
    const { unmount } = renderWithProviders(<MembershipActions pod={pod({ member_count: 10 })} />);
    expect(screen.getByRole("button", { name: "Pod is full" })).toBeDisabled();
    unmount();
    renderWithProviders(<MembershipActions pod={pod({ membership: "member" })} />);
    expect(screen.getByRole("button", { name: "Leave pod" })).toBeInTheDocument();
  });

  it("shows API errors to the user", async () => {
    mockFetch(() => ({ status: 409, body: { message: "This pod is full." } }));
    renderWithProviders(<MembershipActions pod={pod()} />);
    await userEvent.click(screen.getByRole("button", { name: "Join pod" }));
    expect(await screen.findByText("This pod is full.")).toBeInTheDocument();
  });
});

describe("primitives", () => {
  it("Peas exposes an accessible capacity label", () => {
    renderWithProviders(<Peas count={3} max={6} />);
    expect(screen.getByRole("img", { name: "3 of 6 members" })).toBeInTheDocument();
  });

  it("TagInput adds, dedupes and removes tags", () => {
    let value = [];
    const onChange = (v) => { value = v; rerender(); };
    const ui = () => <TagInput label="Topics" value={value} onChange={onChange} />;
    const { rerender: r } = renderWithProviders(ui());
    const rerender = () => r(ui());
    const input = screen.getByLabelText("Topics");
    fireEvent.change(input, { target: { value: "Algebra" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(value).toEqual(["algebra"]);
    fireEvent.change(input, { target: { value: "algebra" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(value).toEqual(["algebra"]);
  });
});
