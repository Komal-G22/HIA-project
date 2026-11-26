$langs = @('en','kn','hi','ta','te')
foreach ($lang in $langs) {
  $raw = Get-Content "C:\Users\Komal\Desktop\HIA-clean\messages\$lang.json" -Raw -Encoding UTF8
  $data = $raw | ConvertFrom-Json
  $nav = $data.navigation
  $home = $nav.home
  $about = $nav.about
  $industries = $nav.industries
  $members = $nav.members
  $events = $nav.events
  $resources = $nav.resources
  $opportunities = $nav.opportunities
  $contact = $nav.contact
  $login = $nav.login
  $apply = $nav.apply
  Write-Host "[$lang]"
  Write-Host "  home: $home"
  Write-Host "  about: $about"
  Write-Host "  industries: $industries"
  Write-Host "  members: $members"
  Write-Host "  events: $events"
  Write-Host "  resources: $resources"
  Write-Host "  opportunities: $opportunities"
  Write-Host "  contact: $contact"
  Write-Host "  login: $login"
  Write-Host "  apply: $apply"
  Write-Host ""
}
