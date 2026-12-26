// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { countries } from "../data/countries";
import { t } from "../i18n";
import { LeaderboardProfileDialog } from "./LeaderboardProfileDialog";

afterEach(cleanup);

const crossing = countries.find((c) => c.crossesEquator)!.code;
const plain = countries.find((c) => !c.crossesEquator)!.code;

function open(props: Partial<Parameters<typeof LeaderboardProfileDialog>[0]> = {}) {
  const onSave = vi.fn(async () => null);
  const onClose = vi.fn();
  render(<LeaderboardProfileDialog initial={null} onSave={onSave} onClose={onClose} {...props} />);
  return { onSave, onClose };
}

const name = () => screen.getByLabelText(new RegExp(`^${t.leaderboardProfile.name}`)) as HTMLInputElement;
const country = () => screen.getByLabelText(new RegExp(`^${t.leaderboardProfile.country.replace(/[()]/g, "\\$&")}`)) as HTMLSelectElement;
const save = () => screen.getByRole("button", { name: t.leaderboardProfile.save }) as HTMLButtonElement;

describe("LeaderboardProfileDialog", () => {
  it("starts empty and opted in for a new profile, and fills in an existing one", () => {
    open();
    expect(name().value).toBe("");
    expect((screen.getByLabelText(t.leaderboardProfile.optIn) as HTMLInputElement).checked).toBe(true);
    cleanup();
    open({ initial: { displayName: "Mia", countryCode: plain, hemisphere: null, leaderboardOptIn: false } });
    expect(name().value).toBe("Mia");
    expect(country().value).toBe(plain);
    expect((screen.getByLabelText(t.leaderboardProfile.optIn) as HTMLInputElement).checked).toBe(false);
  });

  it("saves the trimmed name and the chosen country, without a hemisphere for a one-sided country", async () => {
    const { onSave } = open();
    fireEvent.change(name(), { target: { value: "  Mia Ray  " } });
    fireEvent.change(country(), { target: { value: plain } });
    await act(async () => void fireEvent.click(save()));
    expect(onSave).toHaveBeenCalledWith({ displayName: "Mia Ray", countryCode: plain, hemisphere: null, leaderboardOptIn: true });
  });

  it("rejects a name that is too short without saving", async () => {
    const { onSave } = open();
    fireEvent.change(name(), { target: { value: "ab" } });
    await act(async () => void fireEvent.click(save()));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe(t.leaderboardProfile.problems.short);
    expect(name().getAttribute("aria-invalid")).toBe("true");
  });

  it("asks which side of the equator for a country that crosses it, and blocks Save until chosen", async () => {
    const { onSave } = open();
    fireEvent.change(name(), { target: { value: "Mia Ray" } });
    expect(screen.queryByText(t.leaderboardProfile.hemisphere)).toBeNull();
    fireEvent.change(country(), { target: { value: crossing } });
    expect(screen.getByText(t.leaderboardProfile.hemisphere)).toBeTruthy();
    expect(save().disabled).toBe(true);
    fireEvent.click(screen.getByLabelText(t.leaderboard.hemisphereS));
    expect(save().disabled).toBe(false);
    await act(async () => void fireEvent.click(save()));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ countryCode: crossing, hemisphere: "S" }));
  });

  it("shows the problem the server reports and lets the player try again", async () => {
    const onSave = vi.fn(async () => "taken" as const);
    open({ onSave });
    fireEvent.change(name(), { target: { value: "Mia Ray" } });
    await act(async () => void fireEvent.click(save()));
    expect(screen.getByRole("alert").textContent).toBe(t.leaderboardProfile.problems.taken);
    expect(save().disabled).toBe(false);
  });

  it("cannot be closed from the backdrop or Cancel while saving", async () => {
    let finish: (v: null) => void = () => {};
    const onClose = vi.fn();
    open({ onClose, onSave: () => new Promise<null>((resolve) => (finish = resolve)) });
    fireEvent.change(name(), { target: { value: "Mia Ray" } });
    fireEvent.click(save());
    fireEvent.click(document.querySelector(".overlay")!);
    expect((screen.getByRole("button", { name: t.leaderboardProfile.cancel }) as HTMLButtonElement).disabled).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => finish(null));
  });
});
