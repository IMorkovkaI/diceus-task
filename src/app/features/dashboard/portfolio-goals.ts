import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PortfolioGoal } from './data-access/dashboard.models';

@Component({
  selector: 'app-portfolio-goals',
  template: `
    <h2>Portfolio goals</h2>
    <div class="goals">
      @for (goal of goals(); track goal.id) {
        <section class="goal" [attr.aria-label]="goal.label">
          <h3>{{goal.label}}</h3>
          @if (goal.kind === 'loss' || goal.kind === 'retention') {
            <div class="gauge" [class.retention]="goal.kind === 'retention'">
              <span class="target-marker" [style.left.%]="marker(goal)">{{goal.kind === 'loss' ? 'TG:' + goal.target + '%' : 'TG:' + (goal.min ?? 85) + '–' + (goal.max ?? 90) + '%'}}</span>
              <div class="gauge-track" role="meter" [attr.aria-label]="goal.label" aria-valuemin="0" aria-valuemax="100"
                [attr.aria-valuenow]="goal.value"><b [style.left.%]="valueMarker(goal)">{{goal.value}}%</b></div>
              <span class="actual-marker" [style.left.%]="valueMarker(goal)">{{goal.kind === 'loss' ? (goal.value - goal.target).toFixed(1) + '% (GOOD)' : 'ON TARGET'}}</span>
            </div>
          } @else {
            <div class="amount-meter">
              <div class="amount-track" role="meter" [attr.aria-label]="goal.label" aria-valuemin="0" [attr.aria-valuemax]="goal.target" [attr.aria-valuenow]="goal.value">
                <b [style.width.%]="percent(goal)">{{millions(goal.value)}}</b>
              </div><span>{{millions(goal.target)}}</span>
            </div>
            <small class="goal-percent">{{percent(goal)}}%</small>
          }
        </section>
      } @empty { <p>No portfolio goals yet.</p> }
    </div>
  `,
  styles: `
    :host {display:block; min-width:0}
    h2 {font-size:clamp(1.13rem,1.3vw,1.5rem);font-weight:550;letter-spacing:-.035em;margin:0 0 1.65rem}
    .goals {display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:1.55rem 2rem}
    .goal {min-width:0}
    h3 {font-size:.72rem;text-transform:uppercase;font-weight:450;color:#c5cad3;margin:0 0 .45rem}
    .gauge {position:relative;padding:1.6rem 0 2rem}
    .gauge-track,.amount-track {height:1.55rem;border-radius:20px;position:relative;overflow:hidden}
    .gauge-track {background:linear-gradient(to right,#3bb979 0 38%,#fdd261 38% 62%,#ba363c 62% 100%)}
    .retention .gauge-track {background:linear-gradient(to right,#ba363c 0 18%,#fdd261 18% 52%,#3bb979 52% 65%,#fdd261 65% 100%)}
    .gauge-track b {position:absolute;transform:translateX(-50%);line-height:1.55rem;color:var(--canvas);font-size:.81rem}
    .target-marker,.actual-marker {position:absolute;transform:translateX(-50%);font-size:.61rem;white-space:nowrap;line-height:1;color:var(--muted)}
    .target-marker {top:0}.actual-marker {bottom:.75rem;color:#69d99e}
    .target-marker::after,.actual-marker::before {content:'';position:absolute;left:50%;transform:translateX(-50%);border-inline:8px solid transparent}
    .target-marker::after {top:.78rem;border-top:8px solid var(--blue)}
    .actual-marker::before {bottom:.65rem;border-bottom:8px solid var(--green)}
    .amount-meter {display:flex;align-items:center;gap:.45rem;color:var(--text);font-size:.85rem}
    .amount-track {flex:1;background:#323b54}
    .amount-track b {display:block;border-radius:0 18px 18px 0;height:100%;text-align:right;padding-right:6px;line-height:1.55rem;background:linear-gradient(90deg,#203052,var(--action-blue));color:white;font-size:.75rem}
    .goal-percent {display:block;text-align:center;padding-right:18%;font-size:.63rem;margin-top:.2rem;color:var(--muted)}
    @media(min-width:1200px) {
      h2 {margin-bottom:1.1rem}
      h3 {margin-bottom:.2rem}
      .goals {grid-template-columns:1fr;gap:clamp(15px,1.35vw,26px)}
      .goal:has(.amount-meter) h3 {line-height:1.28;margin-bottom:0}
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortfolioGoals {
  readonly goals = input.required<PortfolioGoal[]>();
  percent(goal: PortfolioGoal): number {
    return goal.target > 0 ? Math.min(100, Math.floor(goal.value / goal.target * 100)) : 0;
  }
  millions(amount: number): string {
    return '$' + Number((amount / 1_000_000).toFixed(1)) + 'M';
  }
  marker(goal: PortfolioGoal): number {
    return goal.kind === 'retention' ? 59 : Math.min(90, goal.target);
  }
  valueMarker(goal: PortfolioGoal): number {
    return goal.kind === 'retention' ? Math.min(88, Math.max(10, (goal.value - (goal.min ?? 85)) * 3 + 50)) : Math.min(90, Math.max(10, goal.value - 12));
  }
}
